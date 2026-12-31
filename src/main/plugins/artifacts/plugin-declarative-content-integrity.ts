import { hasDeclarativePluginContributions } from '../../../shared/plugins/approval/plugin-consent-fingerprint'
import type { PluginManifest } from '../../../shared/plugins/manifest/plugin-manifest'
import { resolvePluginManifestFilename } from './plugin-manifest-file'
import { hashPluginTree, type PluginTreeHashResult } from './plugin-content-hash'
import { pluginTreeHashMatches } from './plugin-content-integrity'
import type { ValidDiscoveredPlugin } from '../discovery/plugin-discovery'

/** The bytes approval of declarative points names. A dev folder binds only the manifest (which holds
 *  shortcuts and MCP servers) and its recipe and skill files: its worker and panels are the author's working
 *  copy, and binding them would ask for approval again on every save. */
export async function hashDeclarativePluginContent(
  rootDir: string,
  manifest: PluginManifest,
  isDev: boolean,
  fileDigests?: Map<string, string>
): Promise<PluginTreeHashResult> {
  if (!isDev) {
    return hashPluginTree(rootDir, { fileDigests })
  }
  const bound = [
    await resolvePluginManifestFilename(rootDir),
    ...manifest.contributes.vmRecipes.map(({ path }) => path)
  ]
  const skillPrefixes = manifest.contributes.skills.map(
    ({ path }) => `${path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase()}/`
  )
  return hashPluginTree(rootDir, {
    devFolder: true,
    fileDigests,
    only: new Set(bound.map((path) => path.replaceAll('\\', '/').toLowerCase())),
    ...(skillPrefixes.length > 0 ? { onlyPrefixes: skillPrefixes } : {})
  })
}

/** Declarative bytes execute later, so every read must still match the content identity the
 *  user reviewed rather than a cached discovery-time snapshot. */
export async function verifyDeclarativePluginContent(
  plugin: ValidDiscoveredPlugin,
  fileDigests?: Map<string, string>
): Promise<void> {
  if (!hasDeclarativePluginContributions(plugin.manifest)) {
    return
  }
  if (!plugin.consentContentHash) {
    throw new Error(`plugin ${plugin.pluginKey} has no declarative consent content identity`)
  }
  const actual = await hashDeclarativePluginContent(
    plugin.rootDir,
    plugin.manifest,
    plugin.isDev,
    fileDigests
  )
  if (!actual.ok) {
    throw new Error(`plugin ${plugin.pluginKey} declarative content is unreadable: ${actual.error}`)
  }
  if (!pluginTreeHashMatches(actual.hash, plugin.consentContentHash)) {
    throw new Error(`plugin ${plugin.pluginKey} declarative content changed since it was reviewed`)
  }
}
