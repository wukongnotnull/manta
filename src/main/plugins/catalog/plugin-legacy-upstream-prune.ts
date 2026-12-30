import {
  LEGACY_UPSTREAM_MARKETPLACE_URLS,
  isSameGitRepository
} from '../../../shared/plugins/catalog/plugin-marketplace'
import type { PluginMarketplaceStore } from './plugin-marketplace-store'

/** Removes legacy upstream Orca catalogs once so existing Manta installs migrate to manta-extensions. */
export async function pruneLegacyUpstreamSourcesOnce(
  store: PluginMarketplaceStore,
  onRemoved?: (sourceId: string) => void
): Promise<boolean> {
  if (await store.hasSeededDefault('prune-upstream-catalogs')) {
    return false
  }
  const sources = await store.listSources()
  let pruned = false
  for (const candidate of sources) {
    const isLegacyUpstream = LEGACY_UPSTREAM_MARKETPLACE_URLS.some((url) =>
      isSameGitRepository(candidate.source.url, url)
    )
    if (!isLegacyUpstream) {
      continue
    }
    if (await store.removeSource(candidate.id)) {
      onRemoved?.(candidate.id)
      pruned = true
    }
  }
  await store.markDefaultSeeded('prune-upstream-catalogs')
  return pruned
}
