import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { errnoCodeOrUnknown } from '../../shared/errors/errno-code'
import type { ExtensionSkillSource } from './extension-skill-state'

export function extensionSkillStatePath(directory: string) {
  return join(directory, 'extension-skills-state.v1.json')
}

export async function syncHostExtensionSkills(
  userDataPath: string,
  declared: readonly ExtensionSkillSource[],
  held: ReadonlySet<string>,
  signal: AbortSignal
) {
  if (!declared.length) {
    try {
      await stat(extensionSkillStatePath(join(userDataPath, 'skill-installs')))
    } catch (error) {
      if (errnoCodeOrUnknown(error) !== 'ENOENT') {
        throw error
      }
      return { settled: true, wrote: false, issues: [] }
    }
  }
  signal.throwIfAborted()
  const { localBundledSkillInput } =
    await import('./bundled-skill-install/bundled-skill-local-host')
  const { syncExtensionSkills } = await import('./extension-skill-sync')
  const host = await localBundledSkillInput({
    userDataPath,
    destination: { scope: 'global', homeDirectory: homedir() },
    selection: {},
    ...(!declared.length ? { agents: [] } : {})
  })
  signal.throwIfAborted()
  return syncExtensionSkills({ ...host, declared, held, signal })
}

// A disabled host can start without constructing the extension service after an interrupted removal.
export function cleanDisabledExtensionSkills(userDataPath: string, signal: AbortSignal) {
  let retry: ReturnType<typeof setTimeout> | undefined
  signal.addEventListener('abort', () => clearTimeout(retry), { once: true })
  async function clean(delay: number) {
    try {
      const result = await syncHostExtensionSkills(userDataPath, [], new Set(), signal)
      if (result.settled) {
        return
      }
    } catch (error) {
      if (!signal.aborted) {
        console.warn('[extension-skills] Could not remove disabled skills', error)
      }
    }
    if (!signal.aborted) {
      retry = setTimeout(() => void clean(Math.min(delay * 2, 900_000)), delay)
      retry.unref?.()
    }
  }
  void clean(30_000)
}
