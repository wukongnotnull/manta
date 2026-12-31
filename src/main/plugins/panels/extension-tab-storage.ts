import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, sep } from 'node:path'
import { errnoCodeOrUnknown } from '../../../shared/errors/errno-code'
import { renameFileWithWindowsRetryAsync } from '../../../shared/file-write/windows-retry-file-operations'
import type { PluginHostCallOutcome } from '../../../shared/plugins/frames/plugin-protocol'
import type {
  PluginHostMethodName,
  PluginHostResult
} from '../../../shared/plugins/workers/plugin-host-api'
import { isQualifiedPluginKey } from '../../../shared/plugins/frames/plugin-tab-key'
import {
  PLUGIN_STORAGE_KEY_LIMIT,
  PLUGIN_STORAGE_TOTAL_MAX_BYTES,
  storageDeleteParams,
  storageSetParams
} from '../../../shared/plugins/workers/plugin-host-api-storage-schemas'
import { pluginDataDir } from '../storage/plugin-storage-store'

type Values = Record<string, unknown>
type ExtensionTabStateMethod = Extract<PluginHostMethodName, `tabs.state.${string}`>
type ExtensionTabStateOutcome<M extends ExtensionTabStateMethod> =
  | { ok: true; value: PluginHostResult<M> }
  | Extract<PluginHostCallOutcome, { ok: false }>
type Request<M extends ExtensionTabStateMethod = ExtensionTabStateMethod> = {
  dataDir: string
  extensionKey: string
  sessionKey: string
  executionHostId?: string
  worktreeId: string | null
  tabId: string
  method: M
  params: unknown
}
const drafts = new Map<string, Values>()
const fileQueues = new Map<string, Promise<void>>()
const sessionFile = 'extension-tabs.json'
const sessionPrefix = (key: string) => `${createHash('sha256').update(key).digest('hex')}/`
const failure = (
  error: string,
  code: 'action_failed' | 'too_large' | 'invalid_params' = 'action_failed'
): PluginHostCallOutcome => ({ ok: false, code, error })

function isValues(value: unknown): value is Values {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readValues(file: string): Promise<Values> {
  let info
  try {
    info = await stat(file)
  } catch (error) {
    if (errnoCodeOrUnknown(error) === 'ENOENT') {
      return {}
    }
    throw error
  }
  if (info.size > PLUGIN_STORAGE_TOTAL_MAX_BYTES) {
    throw new Error('State file too large')
  }
  const value: unknown = JSON.parse(await readFile(file, 'utf8'))
  if (!isValues(value)) {
    throw new Error('Invalid state file')
  }
  return value
}

function enqueueFile<T>(file: string, run: () => Promise<T>): Promise<T> {
  const previous = fileQueues.get(file) ?? Promise.resolve()
  const result = previous.then(run, run)
  const queue = result.then(
    () => undefined,
    () => undefined
  )
  fileQueues.set(file, queue)
  void queue.then(() => {
    if (fileQueues.get(file) === queue) {
      fileQueues.delete(file)
    }
  })
  return result
}

async function writeStateFile(file: string, body: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  const tempFile = `${file}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(tempFile, body, { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    await renameFileWithWindowsRetryAsync(tempFile, file)
  } catch (error) {
    await rm(tempFile, { force: true })
    throw error
  }
}

async function writeValues(file: string, values: Values): Promise<void> {
  await writeStateFile(file, JSON.stringify(values))
}

export function extensionTabStorage<M extends ExtensionTabStateMethod>(
  input: Request<M>
): Promise<ExtensionTabStateOutcome<M>>
export function extensionTabStorage(input: Request): Promise<PluginHostCallOutcome> {
  const { dataDir, extensionKey, sessionKey, worktreeId, tabId, method, params } = input
  const file = join(pluginDataDir(dataDir, extensionKey), sessionFile)
  return enqueueFile(file, async () => {
    try {
      const transient = sessionKey === 'new-session'
      const values = transient ? { ...drafts.get(file) } : await readValues(file)
      const session = sessionPrefix(sessionKey)
      const prefix =
        session +
        sessionPrefix(JSON.stringify([input.executionHostId ?? 'local', worktreeId, tabId]))
      if (method === 'tabs.state.keys') {
        const keys = Object.keys(values)
          .filter((k) => k.startsWith(prefix))
          .map((k) => k.slice(prefix.length))
        return { ok: true, value: { keys } }
      }
      const parsed = (
        method === 'tabs.state.set' ? storageSetParams : storageDeleteParams
      ).safeParse(params)
      if (!parsed.success) {
        return failure('Invalid state parameters', 'invalid_params')
      }
      const key = prefix + parsed.data.key
      if (method === 'tabs.state.get') {
        return { ok: true, value: { value: values[key] ?? null } }
      }
      if (method === 'tabs.state.delete') {
        delete values[key]
      } else if (method === 'tabs.state.set' && 'value' in parsed.data) {
        if (Buffer.byteLength(JSON.stringify(parsed.data.value)) > 32 * 1024) {
          return failure('State value exceeds 32 KiB', 'too_large')
        }
        values[key] = parsed.data.value
        const keys = Object.keys(values)
        if (keys.length > PLUGIN_STORAGE_KEY_LIMIT) {
          return failure('Session state key limit reached', 'too_large')
        }
        const bytes = keys
          .filter((k) => k.startsWith(session))
          .reduce((sum, k) => sum + Buffer.byteLength(JSON.stringify(values[k])), 0)
        if (bytes > 256 * 1024) {
          return failure('Session state exceeds 256 KiB', 'too_large')
        }
      } else {
        return failure('Unknown state method', 'invalid_params')
      }
      const body = JSON.stringify(values)
      if (Buffer.byteLength(body) > PLUGIN_STORAGE_TOTAL_MAX_BYTES) {
        return failure('Extension state exceeds 5 MiB', 'too_large')
      }
      if (transient) {
        drafts.set(file, values)
      } else {
        await writeStateFile(file, body)
      }
      return { ok: true, value: { ok: true } }
    } catch {
      return failure('Could not access local tab state')
    }
  })
}

export async function deleteExtensionTabSession(
  dataDir: string,
  sessionKey: string
): Promise<void> {
  if (sessionKey === 'new-session') {
    const dataDirPrefix = dataDir.endsWith(sep) ? dataDir : `${dataDir}${sep}`
    for (const file of drafts.keys()) {
      if (file.startsWith(dataDirPrefix)) {
        drafts.delete(file)
      }
    }
    return
  }
  const prefix = sessionPrefix(sessionKey)
  let dirs
  try {
    dirs = await readdir(dataDir, { withFileTypes: true })
  } catch (error) {
    if (errnoCodeOrUnknown(error) === 'ENOENT') {
      return
    }
    throw error
  }
  await Promise.all(
    dirs.map(async (dir) => {
      if (!dir.isDirectory() || !isQualifiedPluginKey(dir.name)) {
        return
      }
      const file = join(dataDir, dir.name, sessionFile)
      await enqueueFile(file, async () => {
        const values = await readValues(file)
        const keys = Object.keys(values).filter((k) => k.startsWith(prefix))
        if (!keys.length) {
          return
        }
        for (const key of keys) {
          delete values[key]
        }
        await writeValues(file, values)
      })
    })
  )
}

export function clearExtensionTabDraft(dataDir: string, extensionKey: string): void {
  drafts.delete(join(pluginDataDir(dataDir, extensionKey), sessionFile))
}
