import type { SetupTrustMismatch } from '../../../../../shared/worktree/create-types'
import type { RuntimeEnvironmentSshBucket } from '../../../store/slices/ssh/runtime-environment-ssh'
import React, { useRef } from 'react'
import { RailPageBody, RailPageScroll } from '@/components/rail-page/RailPage'
import type { AutomationRun } from '../../../../../shared/automations/history/automation-run'
import type {
  ExternalAutomationAction,
  ExternalAutomationJob,
  ExternalAutomationManager
} from '../../../../../shared/automations/external/external-automation'

import type { SshConnectionState } from '../../../../../shared/remote-runtime/ssh/ssh-types'
import type { ProjectHostSetup } from '../../../../../shared/project/project-types'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { RuntimeEnvironmentStatus } from '../../../../../shared/remote-runtime/host-status/runtime-host-status'
import type { AutomationRowAction } from '../hosts/automation-captured-owner'
import type { AutomationHostTarget } from '../hosts/automation-host-client'
import {
  createAutomationListEnterHandler,
  getAutomationListArrowNavigationTarget,
  type AutomationListArrowKey
} from './automation-list-keyboard-navigation'
import type { AutomationListRow } from './automation-list-row-identity'
import type { AutomationPaneTab } from '../automation-page-state'
import { AutomationListFilterPills } from './AutomationListFilterMenu'
import {
  isAutomationListFilterActive,
  type AutomationListFilter,
  type AutomationListViewItem
} from './automation-list-view'
import {
  type AutomationHostFilter,
  automationHostFilterStableKey
} from '../../../../../shared/automations/ownership/automation-host-filter'
import type { AutomationTemplate } from '../authoring/automation-templates'
import type { ExternalAutomationScope } from '../external/external-automation-scope-client'
import { AutomationListLocalRow } from './AutomationListLocalRow'
import { AutomationListExternalRow } from './AutomationListExternalRow'
import {
  AutomationHostFilterNotice,
  AutomationHostLoadSummary
} from '../hosts/AutomationHostFilterNotice'
import { AutomationListEmptyView } from './AutomationListEmptyView'
import {
  offersAutomationTemplates,
  resolveAutomationListEmptyState
} from './automation-list-empty-state'
import type { AutomationListSearchCounts } from './use-automation-list-search'
import { automationHostFilterMenu } from '../hosts/automation-host-filter-entries'
import type { AutomationHostCatalogView } from '../hosts/use-automation-host-catalog'
import type { AutomationHostRecoveryAction } from '../hosts/automation-host-status-descriptors'
import type { AutomationHostCatalogEntry } from '../hosts/automation-host-catalog-types'
import { useAutomationListFocusRecovery } from './use-automation-list-focus-recovery'
import { useTranslate } from '@/i18n/use-translate'
import { AutomationTemplateEmptyState } from '../authoring/AutomationTemplateEmptyState'
import { AutomationListToolbar } from './AutomationListToolbar'
import { useAutomationListGroups } from './use-automation-list-groups'
import { AUTOMATIONS_MEASURE_CLASS } from '../AutomationsPageFrame'

/** The prototype's measure: one centered column the title, controls and cards all share. */
export type AutomationsListPanelProps = {
  tabs: React.ReactNode
  notice: React.ReactNode
  hasListItems: boolean
  hasFilteredListItems: boolean
  listSearchQuery: string
  isListSearchQueryTooLarge: boolean
  onListSearchQueryChange: (query: string) => void
  listFilter: AutomationListFilter
  onListFilterChange: (filter: AutomationListFilter) => void
  searchCounts: AutomationListSearchCounts
  hostCatalog: AutomationHostCatalogView
  /** "Couldn't check {{host}}", below the host notices; given the toolbar as its focus fallback. */
  uncheckedHostsLine: (focusFallbackRef: React.RefObject<HTMLElement | null>) => React.ReactNode
  onSelectHost: (filter: AutomationHostFilter) => void
  onRecoverHost: (
    action: AutomationHostRecoveryAction,
    entry?: AutomationHostCatalogEntry | null
  ) => void
  /** Both collections as one list in render order. */
  sortedListItems: readonly AutomationListViewItem[]
  selectedRowKey: string | null
  selectedExternalKey: string | null
  relativeNow: number
  repoMap: ReadonlyMap<string, Repo>
  worktreeMap: ReadonlyMap<string, Worktree>
  repoForRow?: (row: AutomationListRow) => Repo | undefined
  worktreeForRow?: (row: AutomationListRow, repo: Repo | undefined) => Worktree | undefined
  projectHostSetups: readonly ProjectHostSetup[]
  sshConnectionStates: ReadonlyMap<string, Pick<SshConnectionState, 'status'>>
  sshStateByEnvironment?: ReadonlyMap<string, RuntimeEnvironmentSshBucket>
  runtimeStatusByEnvironmentId: ReadonlyMap<string, RuntimeEnvironmentStatus>
  hostTargetFor: (row: AutomationListRow) => AutomationHostTarget | null
  hostLabelById?: ReadonlyMap<string, string>
  isActionEnabled: (row: AutomationListRow, action: AutomationRowAction) => boolean
  needsMigration?: (row: AutomationListRow) => boolean
  externalActionKey: string | null
  selectAutomationRow: (rowKey: string | null) => void
  selectExternalKey: (externalKey: string | null) => void
  setActivePaneTab: (tab: AutomationPaneTab) => void
  runNow: (row: AutomationListRow) => void
  openEditDialog: (row: AutomationListRow) => void
  toggleAutomation: (row: AutomationListRow) => void
  reviewSkippedSetup?: (row: AutomationListRow, content: SetupTrustMismatch) => void
  requestDeleteAutomation: (row: AutomationListRow) => void
  requestExternalAction: (
    manager: ExternalAutomationManager,
    job: ExternalAutomationJob,
    action: ExternalAutomationAction,
    scope: ExternalAutomationScope
  ) => void
  openCreateDialog: (template?: AutomationTemplate) => void
  onOpenDetail: () => void
}

export function AutomationsListPanel(props: AutomationsListPanelProps): React.JSX.Element {
  const t = useTranslate()
  const {
    tabs,
    notice,
    hasListItems,
    hasFilteredListItems,
    listSearchQuery,
    isListSearchQueryTooLarge,
    onListSearchQueryChange,
    listFilter,
    onListFilterChange,
    searchCounts,
    hostCatalog,
    uncheckedHostsLine,
    onSelectHost,
    onRecoverHost,
    sortedListItems,
    selectedRowKey,
    selectedExternalKey,
    relativeNow,
    repoMap,
    repoForRow,
    sshConnectionStates,
    hostLabelById,
    needsMigration,
    externalActionKey,
    selectAutomationRow,
    selectExternalKey,
    setActivePaneTab,
    openCreateDialog,
    onOpenDetail
  } = props
  const listRef = useRef<HTMLDivElement>(null)
  // Use the controls row as focus fallback now that it owns host controls.
  const toolbarRef = useRef<HTMLDivElement>(null)
  const pendingKeyboardScrollRef = useRef(false)
  const { showHost, orderedItems } = useAutomationListGroups({
    sortedListItems,
    needsMigration,
    repoForRow,
    repoMap,
    hostLabelById
  })
  const rowKeys = React.useMemo(
    () => orderedItems.filter((item) => item.kind === 'local').map((item) => item.id),
    [orderedItems]
  )
  const visibleItems = React.useMemo(
    () => orderedItems.map((item) => ({ kind: item.kind, id: item.id })),
    [orderedItems]
  )
  useAutomationListFocusRecovery({
    rowKeys,
    containerRef: listRef,
    fallbackRef: toolbarRef
  })
  const handleSearchArrowNavigate = React.useCallback(
    (key: AutomationListArrowKey) => {
      const next = getAutomationListArrowNavigationTarget({
        items: visibleItems,
        selectedId: selectedRowKey,
        selectedExternalKey,
        key
      })
      if (!next) {
        return
      }
      const alreadySelected =
        next.kind === 'local'
          ? selectedExternalKey === null && selectedRowKey === next.id
          : selectedExternalKey === next.id
      if (alreadySelected) {
        listRef.current
          ?.querySelector('[data-current="true"]')
          ?.scrollIntoView({ block: 'nearest' })
        return
      }
      pendingKeyboardScrollRef.current = true
      if (next.kind === 'local') {
        selectExternalKey(null)
        selectAutomationRow(next.id)
      } else {
        selectAutomationRow(null)
        selectExternalKey(next.id)
        setActivePaneTab('overview')
      }
    },
    [
      selectAutomationRow,
      selectExternalKey,
      selectedExternalKey,
      selectedRowKey,
      setActivePaneTab,
      visibleItems
    ]
  )
  const handleSearchEnter = createAutomationListEnterHandler({
    items: visibleItems,
    selectedId: selectedRowKey,
    selectedExternalKey,
    selectAutomationRow,
    selectExternalKey,
    setActivePaneTab,
    onOpenDetail
  })
  React.useEffect(() => {
    if (!pendingKeyboardScrollRef.current) {
      return
    }
    pendingKeyboardScrollRef.current = false
    listRef.current?.querySelector('[data-current="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selectedExternalKey, selectedRowKey])
  const listFilterActive = isAutomationListFilterActive(listFilter)
  // A leftover single-host query scope from before hosts moved into the Filters menu.
  const legacyScopeStableKey = automationHostFilterStableKey(hostCatalog.resolution.effective)
  const { entries: hostEntries, hostKeysWithRows } = hostCatalog
  const hostFilterMenu = React.useMemo(
    () =>
      automationHostFilterMenu({
        entries: hostEntries,
        hostKeysWithRows,
        selectedKeys: listFilter.hostStableKeys,
        legacyScopeKey: legacyScopeStableKey,
        t
      }),
    [hostEntries, hostKeysWithRows, listFilter.hostStableKeys, legacyScopeStableKey, t]
  )
  const emptyStateInput = {
    resolution: hostCatalog.resolution,
    ...searchCounts,
    filterActive: listFilterActive
  }
  const emptyState = resolveAutomationListEmptyState(emptyStateInput, t)
  const selectLocalRow = React.useCallback(
    (rowKey: string) => {
      selectExternalKey(null)
      selectAutomationRow(rowKey)
      onOpenDetail()
    },
    [onOpenDetail, selectAutomationRow, selectExternalKey]
  )
  const selectLocalRowRunsTab = React.useCallback(
    (rowKey: string) => {
      selectExternalKey(null)
      selectAutomationRow(rowKey)
      setActivePaneTab('runs')
      onOpenDetail()
    },
    [onOpenDetail, selectAutomationRow, selectExternalKey, setActivePaneTab]
  )
  const selectExternalRow = React.useCallback(
    (entryKey: string) => {
      selectAutomationRow(null)
      selectExternalKey(entryKey)
      setActivePaneTab('overview')
      onOpenDetail()
    },
    [onOpenDetail, selectAutomationRow, selectExternalKey, setActivePaneTab]
  )
  const rowProps = {
    capturedOwners: hostCatalog.rows.capturedOwners,
    lastRunByAutomationId: EMPTY_AUTOMATION_RUNS,
    relativeNow,
    repoMap,
    worktreeMap: props.worktreeMap,
    repoForRow,
    worktreeForRow: props.worktreeForRow,
    projectHostSetups: props.projectHostSetups,
    sshConnectionStates,
    sshStateByEnvironment: props.sshStateByEnvironment,
    runtimeStatusByEnvironmentId: props.runtimeStatusByEnvironmentId,
    hostTargetFor: props.hostTargetFor,
    hostLabelById,
    isActionEnabled: props.isActionEnabled,
    needsMigration,
    showHost,
    onSelect: selectLocalRow,
    onSelectRunsTab: selectLocalRowRunsTab,
    onRunNow: props.runNow,
    onEdit: props.openEditDialog,
    onToggle: props.toggleAutomation,
    onDelete: props.requestDeleteAutomation,
    onReviewSetup: props.reviewSkippedSetup
  }

  return (
    <RailPageBody>
      <RailPageScroll
        ref={listRef}
        data-contextual-tour-target="automations-list"
        className="scrollbar-sleek min-h-0 flex-1 overflow-auto"
      >
        <div className={AUTOMATIONS_MEASURE_CLASS}>
          <header className="pt-5">
            <h1 className="text-title font-semibold tracking-tight">
              {t('auto.components.automations.AutomationsPage.77c2778945', 'Automations')}
            </h1>
            <p className="mt-1 text-footnote text-muted-foreground">
              {t(
                'auto.components.automations.AutomationsPage.introDescription',
                'Trigger agents on a schedule or when events arrive. Runs execute in background workspaces.'
              )}
            </p>
          </header>
          <div className="mt-3 flex h-9 items-stretch">{tabs}</div>
          <div ref={toolbarRef} className="flex items-center gap-2 pt-2.5">
            <AutomationListToolbar
              listSearchQuery={listSearchQuery}
              isListSearchQueryTooLarge={isListSearchQueryTooLarge}
              onListSearchQueryChange={onListSearchQueryChange}
              onSearchArrowNavigate={handleSearchArrowNavigate}
              onSearchEnter={handleSearchEnter}
              listFilter={listFilter}
              onListFilterChange={onListFilterChange}
              hostEntries={hostFilterMenu.hosts}
            />
          </div>
          {listFilterActive || legacyScopeStableKey !== null ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              <AutomationListFilterPills
                filter={listFilter}
                onChange={onListFilterChange}
                hostLabel={hostFilterMenu.selectedLabel}
                onClearHost={() => {
                  onListFilterChange({ ...listFilter, hostStableKeys: [] })
                  onSelectHost({ kind: 'all' })
                }}
              />
            </div>
          ) : null}
          {notice}
          <AutomationHostFilterNotice
            resolution={hostCatalog.resolution}
            onRecover={(action) => onRecoverHost(action)}
            className="mt-2"
          />
          <AutomationHostLoadSummary {...hostCatalog.loadCounts} />
          {uncheckedHostsLine(toolbarRef)}
          {hasFilteredListItems ? (
            <div className="flex flex-col gap-2.5 pb-10 pt-2.5">
              {orderedItems.map((item) =>
                item.kind === 'local' ? (
                  <AutomationListLocalRow
                    key={item.id}
                    {...rowProps}
                    row={item.row}
                    isSelected={selectedExternalKey === null && selectedRowKey === item.row.key}
                  />
                ) : (
                  <AutomationListExternalRow
                    key={item.id}
                    entry={item.entry}
                    showHost={showHost}
                    isSelected={selectedExternalKey === item.entry.key}
                    relativeNow={relativeNow}
                    sshConnectionStates={sshConnectionStates}
                    externalActionKey={externalActionKey}
                    onSelect={selectExternalRow}
                    onRequestAction={props.requestExternalAction}
                  />
                )
              )}
            </div>
          ) : (
            <div className="pb-10">
              <AutomationListEmptyView
                {...emptyStateInput}
                onRecover={(action) => onRecoverHost(action)}
              />
            </div>
          )}

          {offersAutomationTemplates(emptyState, hasListItems) ? (
            <AutomationTemplateEmptyState onOpenCreate={openCreateDialog} />
          ) : null}
        </div>
      </RailPageScroll>
    </RailPageBody>
  )
}

const EMPTY_AUTOMATION_RUNS: ReadonlyMap<string, AutomationRun> = new Map()
