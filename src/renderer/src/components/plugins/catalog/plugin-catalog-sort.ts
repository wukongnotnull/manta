import type { PluginListEntry } from '../list/plugin-list-entries'
import { pluginAddedAgeMs } from '../../../../../shared/plugins/catalog/plugin-added-at'
import { pluginListedAt } from '../list/plugin-listed-at'

export type PluginCatalogSort = 'popular' | 'newest' | 'name'

function installCountOf(
  entry: PluginListEntry,
  installCounts: Readonly<Record<string, number>>
): number {
  const count = entry.installCountEligible ? installCounts[entry.pluginKey] : undefined
  return typeof count === 'number' && count > 0 ? count : 0
}

function byKey(a: PluginListEntry, b: PluginListEntry): number {
  return a.pluginKey < b.pluginKey ? -1 : a.pluginKey > b.pluginKey ? 1 : 0
}

/**
 * The catalog section's order. Plugins without the sort's data (no public count, no listing date)
 * keep catalog order after the rest, so private catalogs stay together instead of interleaving.
 */
export function sortCatalogEntries(
  entries: readonly PluginListEntry[],
  sort: PluginCatalogSort,
  {
    installCounts,
    catalogRank,
    now,
    locale
  }: {
    installCounts: Readonly<Record<string, number>>
    catalogRank: (entry: PluginListEntry) => number
    now: number
    locale?: string
  }
): PluginListEntry[] {
  const key = (entry: PluginListEntry): number => {
    if (sort === 'popular') {
      return -installCountOf(entry, installCounts)
    }
    if (sort === 'newest') {
      const age = pluginAddedAgeMs(pluginListedAt(entry), now)
      return age === null ? Number.MAX_SAFE_INTEGER : age
    }
    return 0
  }
  const collator =
    sort === 'name' ? new Intl.Collator(locale, { sensitivity: 'base', numeric: true }) : null
  return entries
    .map((entry) => ({ entry, key: key(entry), rank: catalogRank(entry) }))
    .sort((a, b) =>
      collator
        ? collator.compare(a.entry.name, b.entry.name) || byKey(a.entry, b.entry)
        : a.key - b.key || a.rank - b.rank || byKey(a.entry, b.entry)
    )
    .map(({ entry }) => entry)
}
