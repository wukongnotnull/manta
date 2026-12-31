import type { ExtensionSkillSyncIssue } from '../../skills/extension-skill-sync'
import { syncHostExtensionSkills } from '../../skills/extension-skill-host'
import { join } from 'node:path'
import type { ExtensionSkillSource } from '../../skills/extension-skill-state'
import {
  isInvalidDiscoveredPlugin,
  type ValidDiscoveredPlugin
} from '../discovery/plugin-discovery'
import type { PluginService } from '../plugin-service'
import { onPluginRemoved } from '../installation/plugin-removal-events'
import { verifyDeclarativePluginContent } from '../artifacts/plugin-declarative-content-integrity'
import { readExtensionSkillIdentities } from './extension-skill-identities'

export async function verifiedExtensionSkills(extension: ValidDiscoveredPlugin) {
  const files = new Map<string, string>()
  if (extension.manifest.contributes.skills.length === 0) {
    return new Map<string, string>()
  }
  await verifyDeclarativePluginContent(extension, files)
  return readExtensionSkillIdentities(extension.rootDir, extension.manifest, files)
}

export function installExtensionSkillSync(service: PluginService) {
  let running: AbortController | undefined
  let disposed = false
  let failures = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let settled: string | undefined
  async function reconcile(signal: AbortSignal) {
    await service.whenReady()
    const held = new Set<string>()
    const consents = service.options.getPluginConsents()
    const approved: ValidDiscoveredPlugin[] = []
    for (const extension of service.getDiscovered()) {
      if (isInvalidDiscoveredPlugin(extension)) {
        continue
      }
      if (service.isApprovedPlugin(extension)) {
        if (extension.manifest.contributes.skills.length) {
          approved.push(extension)
        }
      } else if (
        service.activationState(extension) === 'pending' &&
        Object.hasOwn(consents, extension.pluginKey)
      ) {
        held.add(extension.pluginKey)
      }
    }
    const userDataPath = service.options.userDataPath
    const version = JSON.stringify([
      service.getCurrentDiscovery()?.scanId,
      approved.map((e) => [e.pluginKey, e.consentFingerprint]),
      [...held]
    ])
    if (version === settled) {
      return true
    }
    settled = undefined
    const declared: ExtensionSkillSource[] = []
    const failed: ExtensionSkillSyncIssue[] = []
    for (const extension of approved) {
      signal.throwIfAborted()
      const { pluginKey: extensionKey, manifest, rootDir } = extension
      try {
        const identities = await verifiedExtensionSkills(extension)
        if (!identities) {
          throw new Error('Could not verify skill files')
        }
        for (const skill of manifest.contributes.skills) {
          declared.push({
            extensionKey,
            extensionName: manifest.name,
            skillName: skill.name,
            sourcePath: join(rootDir, ...skill.path.split(/[\\/]/)),
            contentDigest: identities.get(skill.name)!
          })
        }
      } catch (error) {
        console.warn('[extension-skills]', extensionKey, error)
        held.add(extensionKey)
        for (const skill of manifest.contributes.skills) {
          failed.push({ extensionKey, skillName: skill.name, reason: 'sync-failed' })
        }
      }
    }
    signal.throwIfAborted()
    const result = await syncHostExtensionSkills(userDataPath, declared, held, signal)
    if (!disposed) {
      service.extensionSkills.update([...failed, ...result.issues], result.wrote, service)
    }
    if (result.settled && !failed.length) {
      settled = version
      return true
    }
    return false
  }
  async function sync() {
    clearTimeout(retry)
    if (running) {
      running.abort()
      return
    }
    do {
      const run = new AbortController()
      running = run
      try {
        failures = (await reconcile(run.signal)) ? 0 : failures + 1
      } catch (error) {
        if (!run.signal.aborted) {
          console.warn('[extension-skills] Sync failed', error)
          failures++
        }
      } finally {
        running = undefined
      }
      if (!run.signal.aborted) {
        break
      }
    } while (!disposed)
    if (!disposed && failures) {
      retry = setTimeout(() => void sync(), Math.min(30_000 * 2 ** (failures - 1), 900_000))
      retry.unref?.()
    }
  }
  const stop = service.onChanged((event) => {
    if (event.contentPacksChanged) {
      void sync()
    }
  })
  const removed = onPluginRemoved(() => void sync())
  if (service.getCurrentDiscovery()) {
    void sync()
  }
  return () => {
    disposed = true
    running?.abort()
    clearTimeout(retry)
    stop()
    removed()
  }
}
