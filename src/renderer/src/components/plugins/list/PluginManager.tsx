import { useExtensionDetailRequest } from '../state/extension-detail-request'
import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react'
import type { PluginHostListEntry } from '../../../../../shared/plugins/plugin-list-entry'
import { translate } from '@/i18n/i18n'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import { uiNumberFormat } from '@/i18n/ui-intl-formatters'
import { Button } from '../../ui/button'
import { PluginCatalogLayout, type PluginCatalogFilter } from './PluginCatalogLayout'
import type { PluginListEntry } from './plugin-list-entries'
import { usePluginManagerEntries } from './use-plugin-manager-entries'
import type { InstalledRowHandlers } from './PluginManagerRows'
import { PluginMarketplaceSourceDialog } from '../dialogs/PluginMarketplaceSourceDialog'
import { PluginCatalogLinkDialog } from '../dialogs/PluginCatalogLinkDialog'
import { usePluginInstallLink } from '../state/use-plugin-install-link'
import { usePluginBrowseRequest } from '../state/use-plugin-browse-request'
import { usePluginCatalog } from '../state/use-plugin-catalog'
import { usePluginHoverPrefetch } from '../state/use-plugin-hover-prefetch'
import { usePluginInstallAction } from '../state/use-plugin-install-action'
import { usePluginUpdateDialog } from '../state/use-plugin-update-dialog'
import {
  CatalogNotice,
  PluginCatalogSourceNotices,
  type CatalogCardHandlers
} from '../catalog/PluginCatalogGroups'
import { PluginBrowseAll } from '../catalog/PluginBrowseAll'
import { usePluginBrowseList } from '../catalog/use-plugin-browse-list'
import { PluginListUtilities } from './PluginListToolbar'
import { PluginNoMatches, PluginPageMissing } from './PluginListEmptyStates'
import { PluginUpdateAllDialog } from '../dialogs/PluginUpdateAllDialog'
import { PluginInstalledSection } from './PluginInstalledSection'
import { matchesPluginState, usePluginManagerFilterRows } from './use-plugin-manager-filter-rows'
import {
  matchesPluginFilter,
  NO_PLUGIN_LIST_FILTER,
  pluginFilterSize,
  type PluginListFilter
} from './plugin-list-filter'
import { PluginDetailPage } from '../page/PluginDetailPage'
import { useOrcaVersion, type PluginPageNavigation } from '../state/use-plugin-page-navigation'
import type { PluginLogsState } from '../state/use-plugin-logs'

function resultCountLabel(count: number, t: Translate = translate): string {
  return count === 1
    ? t('auto.components.settings.PluginManager.resultCountOne', '1 plugin matches')
    : t('auto.components.settings.PluginManager.resultCount', '{{value0}} plugins match', {
        value0: count
      })
}

function byName(a: PluginListEntry, b: PluginListEntry): number {
  return a.name.localeCompare(b.name) || (a.pluginKey < b.pluginKey ? -1 : 1)
}

type PluginManagerProps = {
  plugins: readonly PluginHostListEntry[]
  pluginsLoading: boolean
  pluginsError: string | null
  busyPluginKeys: ReadonlySet<string>
  handlers: Omit<InstalledRowHandlers, 'onOpen' | 'onViewLogs' | 'onCheckUpdate'>
  onRefreshInstalled: () => Promise<void>
  /** Reloads after an install or update and opens review for any that now need it. */
  onInstalled: (pluginKeys: string | readonly string[]) => Promise<void>
  logsByPlugin: Readonly<Record<string, PluginLogsState>>
  onShowLogs: (pluginKey: string) => void
  onOpenShortcuts: () => void
  page: PluginPageNavigation
  sourcesOpen: boolean
  setSourcesOpen: (open: boolean) => void
  onConsent: (
    pluginKey: string,
    reviewedFingerprint: string,
    decision: 'approve' | 'keep-disabled'
  ) => Promise<void>
  /** The ways to add a plugin outside the catalog, in the search row. */
  addAction?: React.ReactNode
}

export function PluginManager({
  plugins,
  pluginsLoading,
  pluginsError,
  busyPluginKeys,
  handlers,
  onRefreshInstalled,
  onInstalled,
  logsByPlugin,
  onShowLogs,
  onOpenShortcuts,
  page,
  sourcesOpen,
  setSourcesOpen,
  onConsent,
  addAction
}: PluginManagerProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const [search, setSearch] = useState('')
  const [chosenTab, setTab] = useState<PluginCatalogFilter>('all')
  const [listFilter, setListFilter] = useState<PluginListFilter>(NO_PLUGIN_LIST_FILTER)
  const { openKey, open, back } = page
  usePluginBrowseRequest({ page, setTab, setSearch, setListFilter })
  const catalog = usePluginCatalog({ onRefreshInstalled, onOpenRequested: open })
  // Why: an install counts as from a link only while the page that link opened is showing.
  const [linkedKey, setLinkedKey] = useState<string | null>(null)
  const installLink = usePluginInstallLink({
    sources: catalog.sources,
    loading: catalog.loading,
    loadMarketplaceData: catalog.loadMarketplaceData,
    open: (pluginKey) => {
      setLinkedKey(pluginKey)
      open(pluginKey)
    }
  })
  const openEntry = open
  const detail = useExtensionDetailRequest((state) => state.request)
  useEffect(() => {
    if (!detail || pluginsLoading) {
      return
    }
    open(detail.extensionKey)
    useExtensionDetailRequest.setState({
      request: null,
      settingsTarget: detail.settings ? detail.extensionKey : null
    })
  }, [detail, open, pluginsLoading])
  const opened = plugins.find((entry) => entry.pluginKey === openKey)
  const supportsLogs = Boolean(opened && (opened.hasWorker || opened.panels.length))
  const loadLogs = useEffectEvent(onShowLogs)
  useEffect(() => {
    if (openKey && supportsLogs) {
      loadLogs(openKey)
    }
    return () => {
      if (openKey && useExtensionDetailRequest.getState().settingsTarget === openKey) {
        useExtensionDetailRequest.setState({ settingsTarget: null })
      }
    }
  }, [openKey, supportsLogs])
  const isFromInstallLink = useCallback(
    (pluginKey: string) => pluginKey === linkedKey && openKey === linkedKey,
    [linkedKey, openKey]
  )
  const install = usePluginInstallAction({
    fetchPreview: catalog.fetchPreview,
    onInstalled,
    isFromInstallLink
  })
  const prefetch = usePluginHoverPrefetch(catalog.fetchPreview)
  const orcaVersion = useOrcaVersion()
  const entries = usePluginManagerEntries(
    plugins,
    catalog.listings,
    catalog.sources,
    orcaVersion,
    t
  )
  const allEntries = useMemo(
    () => [...entries.installed, ...entries.available],
    [entries.installed, entries.available]
  )
  const query = search.trim()
  const filterSize = pluginFilterSize(listFilter)
  const narrowed = Boolean(query) || filterSize > 0 || chosenTab !== 'all'
  const updates = entries.installed.filter((entry) => entry.updateVersion)
  // Why: once the last update lands the Updates filter is gone, so the list falls back to Installed.
  const filter: PluginCatalogFilter =
    chosenTab === 'updates' && updates.length === 0 ? 'installed' : chosenTab

  const { rows: filterRows, searched } = usePluginManagerFilterRows({
    entries: allEntries,
    query,
    filter,
    listFilter,
    setListFilter,
    setTab,
    sources: catalog.sources
  })

  const visible = useMemo(
    () =>
      searched.filter(
        (entry) => matchesPluginFilter(entry, listFilter) && matchesPluginState(entry, filter)
      ),
    [searched, listFilter, filter]
  )
  const visibleInstalled = useMemo(
    () => visible.filter((entry) => entry.installed !== null).sort(byName),
    [visible]
  )
  const visibleAvailable = useMemo(
    () => visible.filter((entry) => entry.installed === null),
    [visible]
  )

  const updateDialog = usePluginUpdateDialog()
  const rowHandlers: InstalledRowHandlers = {
    ...handlers,
    onOpen: openEntry,
    onViewLogs: (extensionKey) => {
      useExtensionDetailRequest.setState({ logsTarget: extensionKey, settingsTarget: null })
      openEntry(extensionKey)
    },
    onCheckUpdate: (entry) => updateDialog.open([entry])
  }
  const cardHandlers: CatalogCardHandlers = {
    install,
    prefetch,
    openEntry,
    orcaVersion,
    refreshing: catalog.refreshBusy,
    installedHandlers: rowHandlers,
    busyPluginKeys
  }
  const browse = usePluginBrowseList({
    candidates: filter === 'installed' || filter === 'updates' ? [] : visibleAvailable,
    listings: catalog.listings,
    query,
    listFilter,
    filter
  })
  const installedReady = !pluginsLoading && !pluginsError
  const catalogReady = !catalog.loading && (!catalog.error || catalog.sources.length > 0)
  const resultsReady =
    installedReady && (filter === 'installed' || filter === 'updates' || catalogReady)
  const resultCount = filter === 'available' ? browse.rows.length : visible.length
  const nothingMatches = narrowed && resultsReady && resultCount === 0

  const numberFormat = uiNumberFormat({}, intlLocale)
  const resultText = resultsReady
    ? t('auto.components.plugins.PluginManager.resultTally', '{{value0}} / {{value1}} results', {
        value0: numberFormat.format(resultCount),
        value1: numberFormat.format(allEntries.length)
      })
    : null

  const showInstalledSection = filter !== 'available'
  const showCatalogSection = filter === 'all' || filter === 'available'

  const openedEntry = openKey
    ? [...entries.installed, ...entries.available].find((entry) => entry.pluginKey === openKey)
    : null
  const dialogs = (
    <>
      <PluginUpdateAllDialog
        key={updateDialog.opens}
        open={updateDialog.entries !== null}
        entries={updateDialog.entries ?? []}
        orcaVersion={orcaVersion}
        onClose={updateDialog.close}
        onUpdated={onInstalled}
      />
      <PluginMarketplaceSourceDialog
        open={sourcesOpen}
        sources={catalog.sources}
        onOpenChange={setSourcesOpen}
        onChanged={catalog.loadMarketplaceData}
      />
      <PluginCatalogLinkDialog
        catalog={installLink.catalogToAdd}
        onCancel={installLink.cancelCatalog}
        onConfirm={installLink.confirmCatalog}
      />
    </>
  )
  if (openKey && !openedEntry) {
    return (
      <>
        <PluginPageMissing loading={pluginsLoading || catalog.loading} onBack={back} />
        {dialogs}
      </>
    )
  }
  if (openedEntry) {
    return (
      <>
        <PluginDetailPage
          key={openedEntry.pluginKey}
          entry={openedEntry}
          busy={busyPluginKeys.has(openedEntry.pluginKey)}
          orcaVersion={orcaVersion}
          logsState={logsByPlugin[openedEntry.pluginKey]}
          handlers={rowHandlers}
          fetchPreview={catalog.fetchPreview}
          install={install}
          refreshing={catalog.refreshBusy}
          reloadCatalog={catalog.rereadCachedCatalog}
          onConsent={onConsent}
          onBack={back}
          hasPreviousPage={page.previousKey !== null}
          onOpenShortcuts={onOpenShortcuts}
          entries={entries}
          onOpenPlugin={openEntry}
        />
        {dialogs}
      </>
    )
  }

  return (
    <>
      <PluginCatalogLayout
        search={search}
        onSearchChange={setSearch}
        resultText={resultText}
        narrowed={narrowed}
        onClearFilters={() => {
          setSearch('')
          setListFilter(NO_PLUGIN_LIST_FILTER)
          setTab('all')
        }}
        filterRows={filterRows}
        tools={
          <PluginListUtilities
            updateCount={updates.length}
            onUpdateAll={() => updateDialog.open(updates)}
            refreshBusy={catalog.refreshBusy}
            onRefresh={() => void catalog.refresh()}
          />
        }
        addAction={addAction}
      >
        {catalog.error && catalog.sources.length > 0 ? (
          <CatalogNotice
            tone="error"
            title={catalog.error}
            body=""
            actions={
              <Button variant="ghost" size="xs" onClick={() => void catalog.refresh()}>
                {t('auto.components.settings.PluginManager.retry', 'Retry')}
              </Button>
            }
          />
        ) : null}
        {!nothingMatches && (filter === 'all' || filter === 'available') ? (
          <PluginCatalogSourceNotices catalog={catalog} openSources={() => setSourcesOpen(true)} />
        ) : null}
        {nothingMatches ? (
          <PluginNoMatches
            query={query}
            filtered={filterSize > 0 || chosenTab !== 'all'}
            onClear={() => {
              setSearch('')
              setListFilter(NO_PLUGIN_LIST_FILTER)
              setTab('all')
            }}
          />
        ) : (
          <div className="@container/plugin-catalog space-y-8">
            {showInstalledSection ? (
              <PluginInstalledSection
                loading={pluginsLoading}
                error={pluginsError}
                entries={visibleInstalled}
                totalInstalled={entries.installed.length}
                filter={filter}
                cardHandlers={cardHandlers}
                onRetry={() => void onRefreshInstalled()}
              />
            ) : null}
            {showCatalogSection ? (
              <PluginBrowseAll
                browse={browse}
                catalog={catalog}
                cardHandlers={cardHandlers}
                openSources={() => setSourcesOpen(true)}
                title={t('auto.components.plugins.PluginManager.catalogSection', 'Catalog')}
              />
            ) : null}
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {narrowed && resultsReady ? resultCountLabel(resultCount, t) : ''}
        </p>
      </PluginCatalogLayout>
      {dialogs}
    </>
  )
}
