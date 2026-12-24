import { useCallback, useEffect, useRef, useState } from 'react'
import type { PluginMarketplaceHostListing } from '../../../../../preload/api/plugins/plugin-host-api'
import { useNow } from '@/lib/window-activity/use-now'
import { useIntlLocale } from '@/i18n/use-translate'
import { usePluginInstallCountsStore } from '@/store/plugins/installation/plugin-install-counts'
import type { PluginListEntry } from '../list/plugin-list-entries'
import type { PluginListFilter } from '../list/plugin-list-filter'
import { sortCatalogEntries, type PluginCatalogSort } from './plugin-catalog-sort'

export const PAGE_SIZE = 30

/** The nearest ancestor that scrolls vertically, or null when the page itself scrolls. */
export function scrollingAncestor(element: HTMLElement): HTMLElement | null {
  let scroller = element.parentElement
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement
  }
  return scroller
}

type LoadedRows = { listKey: string; shown: number }

/** The catalog section's rows and order; paging is remembered across detail-page navigation. */
export function usePluginBrowseList({
  candidates,
  listings,
  query,
  listFilter,
  filter
}: {
  /** Catalog plugins that pass search and filters, installed or not. */
  candidates: readonly PluginListEntry[]
  listings: readonly PluginMarketplaceHostListing[]
  query: string
  listFilter: PluginListFilter
  /** Changes whenever the visible set does, so paging starts over. */
  filter: string
}): {
  rows: PluginListEntry[]
  sort: PluginCatalogSort
  setSort: (sort: PluginCatalogSort) => void
  listKey: string
  recallLoaded: () => LoadedRows
  rememberLoaded: (loaded: LoadedRows) => void
  ref: React.RefObject<HTMLDivElement | null>
} {
  const [sort, setSort] = useState<PluginCatalogSort>('popular')
  // Why keyed: changing state, search or narrowing is another list, so paging starts over.
  const listKey = JSON.stringify([
    filter,
    query,
    [...listFilter.categories],
    [...listFilter.sourceIds],
    sort
  ])
  // Remember loaded pages across detail navigation so Back can focus the original row.
  const loadedRef = useRef<LoadedRows>({ listKey, shown: PAGE_SIZE })
  // Why here: the Installed state unmounts the list, and coming back from it starts paging over.
  useEffect(() => {
    loadedRef.current = { listKey, shown: PAGE_SIZE }
  }, [listKey])
  const rememberLoaded = useCallback((loaded: LoadedRows) => {
    loadedRef.current = loaded
  }, [])
  const ref = useRef<HTMLDivElement | null>(null)
  const intlLocale = useIntlLocale()
  const installCounts = usePluginInstallCountsStore((state) => state.counts)
  const now = useNow(60_000)
  const catalogOrder = new Map(
    listings.map((listing, index) => [`${listing.marketplaceSourceId}:${listing.pluginKey}`, index])
  )
  const rows = sortCatalogEntries(candidates, sort, {
    installCounts,
    catalogRank: (entry) =>
      catalogOrder.get(`${entry.listing?.marketplaceSourceId}:${entry.pluginKey}`) ??
      Number.MAX_SAFE_INTEGER,
    now,
    locale: intlLocale
  })
  return {
    rows,
    sort,
    setSort,
    listKey,
    recallLoaded: () => loadedRef.current,
    rememberLoaded,
    ref
  }
}
