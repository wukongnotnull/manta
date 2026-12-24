import { join } from 'node:path'
import { mapWithConcurrency } from '../../../shared/concurrency/map-with-concurrency'
import { parseJsonObject } from '../../../shared/workspace-setup/setup-script-import-parsers'
import type { DiscoveredPlugin } from '../../../shared/skills/discovery/plugins'
import { readPluginMetadataFile, safePluginLabel } from './plugin-skill-metadata'
import {
  displayName,
  hasFile,
  listEntries,
  manifestDescription,
  manifestVersion,
  MAX_CONFIG_BYTES,
  MAX_CONTRIBUTION_ENTRIES,
  MAX_PLUGINS_PER_AGENT,
  PLUGIN_SCAN_CONCURRENCY,
  safeKeySegment,
  scanPluginContributions
} from './plugin-scan-shared'

type CodexPluginSection = { key: string; enabled: boolean | null }

/** Codex records plugin enablement in config.toml's flat `[plugins."name@market"]` sections. */
export function parseCodexPluginSections(config: string): CodexPluginSection[] {
  const sections: CodexPluginSection[] = []
  for (const match of config.matchAll(
    /^\[plugins\.(?:"([^"]+)"|'([^']+)')\][^\n]*\n((?:(?!^\[)[\s\S])*)/gm
  )) {
    const key = match[1] || match[2]
    if (!key) {
      continue
    }
    const enabledMatch = match[3].match(/^\s*enabled\s*=\s*(true|false)\b/m)
    sections.push({ key, enabled: enabledMatch ? enabledMatch[1] === 'true' : null })
  }
  return sections
}

export async function scanCodexPluginPackages(args: {
  homeDir: string
  signal?: AbortSignal
}): Promise<DiscoveredPlugin[]> {
  const codexHome = process.env.CODEX_HOME?.trim() || join(args.homeDir, '.codex')
  const config = await readPluginMetadataFile(
    join(codexHome, 'config.toml'),
    args.signal,
    MAX_CONFIG_BYTES
  )
  if (!config) {
    return []
  }
  const sections = parseCodexPluginSections(config).slice(0, MAX_PLUGINS_PER_AGENT)
  const packages = await mapWithConcurrency(
    sections,
    PLUGIN_SCAN_CONCURRENCY,
    async ({ key, enabled }): Promise<DiscoveredPlugin | null> => {
      const [name, marketplace] = key.split('@')
      if (!name || !marketplace || !safeKeySegment(name) || !safeKeySegment(marketplace)) {
        return null
      }
      const cacheRoot = join(codexHome, 'plugins', 'cache', marketplace, name)
      const validVersions: string[] = []
      for (const entry of (await listEntries(cacheRoot)).slice(0, MAX_CONTRIBUTION_ENTRIES)) {
        if (
          (entry.isDirectory() || entry.isSymbolicLink()) &&
          safeKeySegment(entry.name) &&
          (await hasFile(join(cacheRoot, entry.name, '.codex-plugin', 'plugin.json')))
        ) {
          validVersions.push(entry.name)
        }
      }
      // Codex pins no version in config; a single cached manifest is the only unambiguous answer.
      const version = validVersions.length === 1 ? validVersions[0] : null
      const installPath = version ? join(cacheRoot, version) : null
      const manifest = installPath
        ? parseJsonObject(
            await readPluginMetadataFile(
              join(installPath, '.codex-plugin', 'plugin.json'),
              args.signal
            )
          )
        : null
      return {
        id: `plugin:codex:${key}`,
        key,
        name: displayName(manifest?.name, safePluginLabel(name)),
        description: manifestDescription(manifest),
        owner: 'codex',
        version: version ?? manifestVersion(manifest),
        enabled,
        scope: 'user',
        builtin: marketplace === 'openai-bundled',
        marketplace,
        installPath,
        contributions: installPath
          ? await scanPluginContributions(installPath, manifest, args.signal)
          : [],
        updatedAt: null
      }
    }
  )
  return packages.filter((entry): entry is DiscoveredPlugin => entry !== null)
}
