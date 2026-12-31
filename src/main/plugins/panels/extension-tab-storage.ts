import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { writeSecureFile } from '../../../shared/secure-storage/secure-file'
import type { PluginHostCallOutcome } from '../../../shared/plugins/frames/plugin-protocol'
import { isQualifiedPluginKey } from '../../../shared/plugins/frames/plugin-tab-key'
import {
  PLUGIN_STORAGE_KEY_LIMIT,
  PLUGIN_STORAGE_TOTAL_MAX_BYTES,
  storageDeleteParams,
  storageSetParams
} from '../../../shared/plugins/workers/plugin-host-api-storage-schemas'
import { pluginDataDir } from '../storage/plugin-storage-store'

type Values = Record<string, unknown>
type Request = {
  dataDir: string
  extensionKey: string
  sessionKey: string
  executionHostId?: string
  worktreeId: string | null
  tabId: string
  method: string
  params: unknown
}
const drafts = new Map<string, Values>()
const sessionFile = 'extension-tabs.json'
const sessionPrefix = (key: string) => `${createHash('sha256').update(key).digest('hex')}/`
const failure = (
  error: string,
  code: 'action_failed' | 'too_large' | 'invalid_params' = 'action_failed'
): PluginHostCallOutcome => ({ ok: false, code, error })
function readValues(file: string): Values {
  if (!existsSync(file)) {
    return {}
  }
  if (statSync(file).size > PLUGIN_STORAGE_TOTAL_MAX_BYTES) {
    throw new Error('State file too large')
  }
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'))
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid state file')
  }
  return value as Values
}
export function extensionTabStorage(input: Request): PluginHostCallOutcome {
  const { dataDir, extensionKey, sessionKey, worktreeId, tabId, method, params } = input
  try {
    const file = join(pluginDataDir(dataDir, extensionKey), sessionFile)
    const transient = sessionKey === 'new-session'
    const values = transient ? { ...drafts.get(file) } : readValues(file)
    const session = sessionPrefix(sessionKey)
    const prefix =
      session + sessionPrefix(JSON.stringify([input.executionHostId ?? 'local', worktreeId, tabId]))
    if (method === 'tabs.state.keys') {
      const keys = Object.keys(values)
        .filter((k) => k.startsWith(prefix))
        .map((k) => k.slice(prefix.length))
      return { ok: true, value: { keys } }
    }
    const parsed = (method === 'tabs.state.set' ? storageSetParams : storageDeleteParams).safeParse(
      params
    )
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
      writeSecureFile(file, body)
    }
    return { ok: true, value: { ok: true } }
  } catch {
    return failure('Could not access local tab state')
  }
}

export function deleteExtensionTabSession(dataDir: string, sessionKey: string): void {
  if (sessionKey === 'new-session') {
    for (const file of drafts.keys()) {
      if (file.startsWith(join(dataDir, '/'))) {
        drafts.delete(file)
      }
    }
    return
  }
  const prefix = sessionPrefix(sessionKey)
  if (!existsSync(dataDir)) {
    return
  }
  for (const dir of readdirSync(dataDir, { withFileTypes: true })) {
    if (!dir.isDirectory() || !isQualifiedPluginKey(dir.name)) {
      continue
    }
    const file = join(dataDir, dir.name, sessionFile)
    if (!existsSync(file)) {
      continue
    }
    const values = readValues(file)
    const keys = Object.keys(values).filter((k) => k.startsWith(prefix))
    if (!keys.length) {
      continue
    }
    for (const key of keys) {
      delete values[key]
    }
    writeSecureFile(file, JSON.stringify(values))
  }
}

export function clearExtensionTabDraft(dataDir: string, extensionKey: string): void {
  drafts.delete(join(pluginDataDir(dataDir, extensionKey), sessionFile))
}
