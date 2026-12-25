import { basename, isAbsolute, join, relative, sep } from 'node:path'
import { mapWithConcurrency } from '../../../shared/concurrency/map-with-concurrency'
import { parseJsonObject } from '../../../shared/workspace-setup/setup-script-import-parsers'
import type { DiscoveredPlugin } from '../../../shared/skills/discovery/plugins'
import {
  getClaudePluginMetadataPaths,
  readEnabledPlugins,
  selectActiveClaudePluginInstall
} from './claude-plugin-skill-sources'
import { readPluginMetadataFile, safePluginLabel } from './plugin-skill-metadata'
import {
  displayName,
  manifestDescription,
  manifestVersion,
  MAX_PLUGINS_PER_AGENT,
  PLUGIN_SCAN_CONCURRENCY,
  pluginTimestamp,
  scanPluginContributions
} from './plugin-scan-shared'

const claudePathApi = { basename, isAbsolute, join, relative, sep }

type ClaudePluginScanContext = { cwd?: string; settings: (string | null)[] }

/** Resolve every key's active install in one context: user installs repeat per context, project
 *  installs only where their project applies. */
async function scanClaudePluginPackagesInContext(
  installed: Record<string, unknown>,
  context: ClaudePluginScanContext,
  signal?: AbortSignal
): Promise<DiscoveredPlugin[]> {
  const enabled = readEnabledPlugins(context.settings)
  const keys = Object.keys(installed).slice(0, MAX_PLUGINS_PER_AGENT)
  const packages = await mapWithConcurrency(
    keys,
    PLUGIN_SCAN_CONCURRENCY,
    async (key): Promise<DiscoveredPlugin | null> => {
      const rawInstalls = installed[key]
      if (!Array.isArray(rawInstalls)) {
        return null
      }
      const install = selectActiveClaudePluginInstall(rawInstalls, context.cwd, claudePathApi)
      if (!install) {
        return null
      }
      const [name, marketplace] = key.split('@')
      const manifest = parseJsonObject(
        await readPluginMetadataFile(
          join(install.installPath, '.claude-plugin', 'plugin.json'),
          signal
        )
      )
      const scopedId =
        install.scope === 'user'
          ? `plugin:claude:${key}`
          : `plugin:claude:${key}#${install.scope}:${install.projectPath ?? ''}`
      return {
        id: scopedId,
        key,
        name: displayName(manifest?.name, safePluginLabel(name || key)),
        description: manifestDescription(manifest),
        owner: 'claude',
        version: install.version ?? manifestVersion(manifest),
        enabled: enabled.get(key) === true,
        scope: install.scope,
        builtin: false,
        ...(install.projectPath ? { projectPath: install.projectPath } : {}),
        marketplace: marketplace || null,
        installPath: install.installPath,
        contributions: await scanPluginContributions(install.installPath, manifest, signal),
        updatedAt: pluginTimestamp(install.lastUpdated, install.installedAt)
      }
    }
  )
  return packages.filter((entry): entry is DiscoveredPlugin => entry !== null)
}

/** Claude packages across the home context and every scanned project, deduplicated by scoped id. */
export async function scanClaudePluginPackages(args: {
  claudeConfigDir: string
  projectCwds: readonly string[]
  signal?: AbortSignal
}): Promise<DiscoveredPlugin[]> {
  const homePaths = getClaudePluginMetadataPaths(args.claudeConfigDir)
  const [installedPlugins, userSettings] = await Promise.all([
    readPluginMetadataFile(homePaths.installedPlugins, args.signal),
    readPluginMetadataFile(homePaths.settings[0], args.signal)
  ])
  const installed = parseJsonObject(installedPlugins)?.plugins
  if (!installed || typeof installed !== 'object' || Array.isArray(installed)) {
    return []
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the object check above narrows the parsed plugin map for index access.
  const record = installed as Record<string, unknown>
  const contexts: ClaudePluginScanContext[] = [{ settings: [userSettings] }]
  const projectSettings = await mapWithConcurrency(
    args.projectCwds,
    PLUGIN_SCAN_CONCURRENCY,
    async (cwd): Promise<ClaudePluginScanContext> => {
      const paths = getClaudePluginMetadataPaths(args.claudeConfigDir, cwd)
      // The user settings merge underneath the project's own chain, exactly as Claude applies them.
      const projectChain = await Promise.all(
        paths.settings.map((path) => readPluginMetadataFile(path, args.signal))
      )
      return { cwd, settings: projectChain }
    }
  )
  contexts.push(...projectSettings)
  const seen = new Set<string>()
  const packages: DiscoveredPlugin[] = []
  for (const context of contexts) {
    for (const entry of await scanClaudePluginPackagesInContext(record, context, args.signal)) {
      if (!seen.has(entry.id)) {
        seen.add(entry.id)
        packages.push(entry)
      }
    }
  }
  return packages
}
