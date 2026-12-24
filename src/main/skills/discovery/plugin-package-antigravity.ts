import { join } from 'node:path'
import { mapWithConcurrency } from '../../../shared/concurrency/map-with-concurrency'
import {
  asRecord,
  parseJsoncObject
} from '../../../shared/workspace-setup/setup-script-import-parsers'
import type { DiscoveredPlugin } from '../../../shared/skills/discovery/plugins'
import { readAntigravityPluginManifest } from './antigravity-plugin-skill-sources'
import { readPluginMetadataFile, safePluginLabel } from './plugin-skill-metadata'
import { lastAntigravityChatRunsInOrcaHome } from '../../antigravity/antigravity-chat-route'
import {
  displayName,
  listEntries,
  manifestDescription,
  manifestVersion,
  MAX_CONFIG_BYTES,
  MAX_PLUGINS_PER_AGENT,
  PLUGIN_SCAN_CONCURRENCY,
  safeKeySegment,
  scanPluginContributions
} from './plugin-scan-shared'

export async function scanAntigravityPluginPackages(args: {
  homeDir: string
  signal?: AbortSignal
}): Promise<DiscoveredPlugin[]> {
  if (lastAntigravityChatRunsInOrcaHome()) {
    return []
  }
  const geminiRoot = join(args.homeDir, '.gemini')
  const configRoot = join(geminiRoot, 'config')
  const userPluginsRoot = join(configRoot, 'plugins')
  const builtinPluginsRoot = join(geminiRoot, 'antigravity-cli', 'builtin', 'plugins')
  const config = parseJsoncObject(
    await readPluginMetadataFile(join(configRoot, 'config.json'), args.signal, MAX_CONFIG_BYTES)
  )
  const configured = asRecord(config?.plugins) ?? {}
  const userFolders = (await listEntries(userPluginsRoot))
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink())
    .map((entry) => entry.name)
  const builtinFolders = (await listEntries(builtinPluginsRoot))
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink())
    .map((entry) => entry.name)
  const keys = [...new Set([...Object.keys(configured), ...userFolders, ...builtinFolders])]
    .filter(safeKeySegment)
    .sort()
    .slice(0, MAX_PLUGINS_PER_AGENT)
  const packages = await mapWithConcurrency(
    keys,
    PLUGIN_SCAN_CONCURRENCY,
    async (key): Promise<DiscoveredPlugin | null> => {
      const inUser = userFolders.includes(key)
      const inBuiltin = builtinFolders.includes(key)
      const installPath = inUser
        ? join(userPluginsRoot, key)
        : inBuiltin
          ? join(builtinPluginsRoot, key)
          : null
      const entry = asRecord(configured[key])
      const enabledInConfig = typeof entry?.enabled === 'boolean' ? entry.enabled : null
      const manifest = installPath
        ? await readAntigravityPluginManifest(installPath, args.signal)
        : null
      if (installPath && !manifest) {
        // agy skips folders without a usable manifest, so they are not plugins at all.
        return null
      }
      if (!installPath && entry === null) {
        return null
      }
      const enabled = enabledInConfig ?? (manifest ? manifest.disabled !== true : null)
      const installedFrom = asRecord(entry?.installedFrom)
      return {
        id: `plugin:antigravity:${key}`,
        key,
        name: displayName(manifest?.name, safePluginLabel(key)),
        description: manifestDescription(manifest),
        owner: 'antigravity',
        version:
          (typeof installedFrom?.version === 'string' && installedFrom.version) ||
          manifestVersion(manifest),
        enabled,
        scope: 'user',
        builtin: installPath !== null && !inUser,
        marketplace:
          typeof installedFrom?.marketplace === 'string' ? installedFrom.marketplace : null,
        installPath,
        contributions:
          installPath && manifest
            ? await scanPluginContributions(installPath, manifest, args.signal)
            : [],
        updatedAt: null
      }
    }
  )
  return packages.filter((entry): entry is DiscoveredPlugin => entry !== null)
}
