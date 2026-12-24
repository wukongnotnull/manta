import { useMemo } from 'react'
import type { PluginCatalogFilter } from './PluginCatalogLayout'
import { matchesPluginSearch, type PluginListEntry } from './plugin-list-entries'
import { PluginFilterRows } from './PluginFilterRows'
import { PluginCategoryIcon } from './PluginCategoryBadge'
import { pluginCategoryLabel } from './plugin-category-label'
import {
  matchesPluginFilter,
  PLUGIN_LOCAL_SOURCE_ID,
  pluginFilterCategories,
  type PluginListFilter
} from './plugin-list-filter'
import { useTranslate } from '@/i18n/use-translate'

const NO_CATEGORIES: ReadonlySet<string> = new Set()
const NO_SOURCES: ReadonlySet<string> = new Set()

export function matchesPluginState(entry: PluginListEntry, state: PluginCatalogFilter): boolean {
  if (state === 'all') {
    return true
  }
  if (state === 'installed') {
    return entry.installed !== null
  }
  if (state === 'available') {
    return entry.installed === null
  }
  return entry.installed !== null && entry.updateVersion !== null
}

type SourceLike = {
  id: string
  marketplace?: { name?: string | null } | null
  source: { url: string }
}

// Why: counts narrow by every axis but their own, so each row says what picking it would show.
export function usePluginManagerFilterRows({
  entries,
  query,
  filter,
  listFilter,
  setListFilter,
  setTab,
  sources
}: {
  entries: readonly PluginListEntry[]
  query: string
  filter: PluginCatalogFilter
  listFilter: PluginListFilter
  setListFilter: (filter: PluginListFilter) => void
  setTab: (tab: PluginCatalogFilter) => void
  sources: readonly SourceLike[]
}): { rows: React.ReactNode; searched: readonly PluginListEntry[] } {
  const t = useTranslate()
  const searched = useMemo(
    () => entries.filter((entry) => matchesPluginSearch(entry, query)),
    [entries, query]
  )
  const stateCounts = useMemo(() => {
    const typedSourced = searched.filter((entry) => matchesPluginFilter(entry, listFilter))
    return {
      all: typedSourced.length,
      installed: typedSourced.filter((entry) => matchesPluginState(entry, 'installed')).length,
      available: typedSourced.filter((entry) => matchesPluginState(entry, 'available')).length,
      updates: typedSourced.filter((entry) => matchesPluginState(entry, 'updates')).length
    }
  }, [searched, listFilter])
  const typeCounts = useMemo(() => {
    const rest = searched.filter(
      (entry) =>
        matchesPluginState(entry, filter) &&
        matchesPluginFilter(entry, { categories: NO_CATEGORIES, sourceIds: listFilter.sourceIds })
    )
    return new Map(pluginFilterCategories(rest))
  }, [searched, filter, listFilter.sourceIds])
  const sourceCounts = useMemo(() => {
    const rest = searched.filter(
      (entry) =>
        matchesPluginState(entry, filter) &&
        matchesPluginFilter(entry, { categories: listFilter.categories, sourceIds: NO_SOURCES })
    )
    const counts = new Map<string, number>()
    let local = 0
    for (const entry of rest) {
      if (entry.catalogIds.length === 0) {
        local += 1
      }
      for (const sourceId of new Set(entry.catalogIds)) {
        counts.set(sourceId, (counts.get(sourceId) ?? 0) + 1)
      }
    }
    return { counts, local }
  }, [searched, filter, listFilter.categories])

  const stateChoices = [
    {
      value: 'installed',
      label: t('auto.components.pluginCatalog.PluginCatalogLayout.installed', 'Installed'),
      count: stateCounts.installed
    },
    {
      value: 'available',
      label: t('auto.components.plugins.PluginManager.available', 'Available'),
      count: stateCounts.available
    },
    ...(stateCounts.updates > 0
      ? [
          {
            value: 'updates',
            label: t('auto.components.pluginCatalog.PluginCatalogLayout.updates', 'Updates'),
            count: stateCounts.updates
          }
        ]
      : [])
  ]
  const typeChoices = [...typeCounts.entries()].map(([kind, count]) => ({
    value: kind,
    label: pluginCategoryLabel(kind, t),
    count,
    icon: <PluginCategoryIcon category={kind} />
  }))
  const sourceChoices = [
    ...sources
      .filter((source) => (sourceCounts.counts.get(source.id) ?? 0) > 0)
      .map((source) => ({
        value: source.id,
        label: source.marketplace?.name ?? source.source.url,
        count: sourceCounts.counts.get(source.id) ?? 0
      })),
    ...(sourceCounts.local > 0
      ? [
          {
            value: PLUGIN_LOCAL_SOURCE_ID,
            label: t('auto.components.plugins.PluginManager.localSource', 'This machine'),
            count: sourceCounts.local
          }
        ]
      : [])
  ]
  const singleKind = [...listFilter.categories][0]
  const singleSource = [...listFilter.sourceIds][0]
  const rows = (
    <PluginFilterRows
      source={
        sourceChoices.length > 1
          ? {
              allLabel: t('auto.components.pluginCatalog.PluginCatalogLayout.all', 'All'),
              choices: sourceChoices,
              value: singleSource ?? 'all',
              onChange: (value) =>
                setListFilter({
                  ...listFilter,
                  sourceIds: value === 'all' ? new Set() : new Set([value])
                })
            }
          : null
      }
      type={
        typeChoices.length > 0
          ? {
              allLabel: t('auto.components.plugins.PluginManager.allTypes', 'All types'),
              choices: typeChoices,
              value: singleKind ?? 'all',
              onChange: (value) =>
                setListFilter({
                  ...listFilter,
                  categories: value === 'all' ? new Set() : new Set([value])
                })
            }
          : null
      }
      state={{
        allLabel: t('auto.components.pluginCatalog.PluginCatalogLayout.all', 'All'),
        allCount: stateCounts.all,
        choices: stateChoices,
        value: filter,
        onChange: (value) => {
          if (
            value === 'all' ||
            value === 'installed' ||
            value === 'available' ||
            value === 'updates'
          ) {
            setTab(value)
          }
        }
      }}
    />
  )
  return { rows, searched }
}
