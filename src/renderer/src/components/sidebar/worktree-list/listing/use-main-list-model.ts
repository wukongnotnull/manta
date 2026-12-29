import { useCallback, useMemo, useState } from 'react'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  canHidePoppedOut,
  currentWindowKey
} from '@/lib/workspace/ownership/window-ownership-client'
import { useWindowOwnershipIndex } from '@/lib/workspace/ownership/window-ownership-index'
import { useBotListedWorktreeIdentities } from '@/components/bots/use-bot-listed-worktree-identities'
import { useSidebarListSession } from '@/components/sidebar/sidebar-feed/sidebar-list-session'
import '../../../../../../shared/folder-workspaces/folder-workspace-execution-host'
import {
  getLocalExecutionHostLabel,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { getHostDisplayLabelOverrides } from '../../../../../../shared/execution-host/host-setting-overrides'
import {
  planSidebarFeedRows,
  renderSidebarFeedRows,
  type SidebarFeedView
} from '../../../../../../shared/sidebar-list/feed/sidebar-feed-rows'
import {
  indexSidebarFeed,
  rankSidebarFeedWorktrees
} from '../../../../../../shared/sidebar-list/feed/sidebar-feed-index'
import {
  filterReposForVisibleHosts,
  getVisibleSidebarHostIdSet
} from '../../../../../../shared/sidebar-list/hosts/host-filtering'
import { mergeDraggedHostSectionOrder } from '../../../../../../shared/sidebar-list/hosts/host-section-order'
import { withoutPoppedOutRepos } from '../../../../../../shared/sidebar-list/windows/popped-out-workspace-filter'
import { sidebarWorkspaceRowFilters } from '../controls/sidebar-filter-actions'
import type { SidebarListModel, SidebarListModelArgs } from './sidebar-list-model'
export { withWindowCreations } from './window-worktree-creations'
import { useMainSidebarFeedDomains } from './use-main-sidebar-feed-domains'
import { useEffectiveCollapsedGroups } from './use-collapsed-groups'
import { useSidebarExternalWorktreeCards } from './use-external-worktree-cards'
import { useOrderHeldWhileEngaged, useProjectRecencyHeldWhileEngaged } from './use-order-hold'
import { useReusedArrayIdentity } from './use-reused-array-identity'
import {
  indexFoldersByKey,
  indexWorktreesByIdentity,
  overlayWindowSectionRows,
  windowFolderRecordOf,
  windowRecordOf
} from './window-record-overlay'

// The window renders its own collapse, so planning never re-runs on a toggle.
const PLANNED_UNCOLLAPSED: ReadonlySet<string> = new Set()

/** Use the phone’s builder over main’s domains, adding desktop state and pending writes; cards read window records. */
export function useMainSidebarListModel(args: SidebarListModelArgs): SidebarListModel {
  const { filterState, sortBy, sortDirection, groupBy, repos, defaultHostId, settings } = args
  useSidebarListSession()
  const domains = useMainSidebarFeedDomains(repos, args.worktreeLineageById)
  const workspaceHostOrder = useAppStoreKey('workspaceHostOrder')
  const { setWorkspaceHostOrder } = appStoreActions
  const catalog = useMemo(
    () => ({ repos, projectGroups: args.projectGroups, projectGrouping: args.projectGrouping }),
    [repos, args.projectGroups, args.projectGrouping]
  )
  const view: SidebarFeedView = useMemo(
    () => ({
      groupBy,
      sortBy,
      sortDirection,
      projectOrderBy: args.projectOrderBy,
      collapsedGroups: PLANNED_UNCOLLAPSED,
      filters: sidebarWorkspaceRowFilters(filterState),
      workspaceHostScope: filterState.workspaceHostScope,
      visibleWorkspaceHostIds: filterState.visibleWorkspaceHostIds,
      workspaceStatuses: args.workspaceStatuses,
      pinnedDisplayPolicy: args.pinnedDisplayPolicy,
      defaultHostId,
      hostLabelOverrides: getHostDisplayLabelOverrides(settings),
      localHostLabel: getLocalExecutionHostLabel(),
      workspaceHostOrder
    }),
    [
      groupBy,
      sortBy,
      sortDirection,
      args.projectOrderBy,
      filterState,
      args.workspaceStatuses,
      args.pinnedDisplayPolicy,
      defaultHostId,
      settings,
      workspaceHostOrder
    ]
  )
  const liveIndex = useMemo(() => indexSidebarFeed(domains, repos), [domains, repos])
  const ranked = useMemo(
    () => rankSidebarFeedWorktrees(liveIndex, sortBy, sortDirection),
    [liveIndex, sortBy, sortDirection]
  )
  const rankedIds = useOrderHeldWhileEngaged(
    useReusedArrayIdentity(ranked),
    sortBy,
    'projects',
    sortDirection
  )
  const index = useProjectRecencyHeldWhileEngaged(liveIndex, args.projectOrderBy)

  const ownershipIndex = useWindowOwnershipIndex()
  const thisWindowKey = currentWindowKey()
  const hidePoppedOutWorkspaces =
    filterState.hidePoppedOutWorkspaces === true &&
    canHidePoppedOut({ effectiveWindowKey: thisWindowKey, projectScope: args.projectWindowScope })
  const { visibleWorkspaceHostIds, workspaceHostScope } = filterState
  const visibleReposForRows = useMemo(() => {
    const visibleHosts = getVisibleSidebarHostIdSet(visibleWorkspaceHostIds, workspaceHostScope)
    const hostRepos = filterReposForVisibleHosts(repos, visibleHosts, defaultHostId)
    return withoutPoppedOutRepos(
      hostRepos,
      hidePoppedOutWorkspaces,
      ownershipIndex,
      defaultHostId,
      thisWindowKey
    )
  }, [
    repos,
    visibleWorkspaceHostIds,
    workspaceHostScope,
    defaultHostId,
    hidePoppedOutWorkspaces,
    ownershipIndex,
    thisWindowKey
  ])
  const externalWorktreeCards = useSidebarExternalWorktreeCards({
    repos,
    visibleReposForRows,
    detectedWorktreesByRepo: args.detectedWorktreesByRepo,
    filterRepoIds: filterState.filterRepoIds
  })
  const { importedWorktreesByRepo, newExternalWorktreesInboxByRepo } = externalWorktreeCards
  // The window-model list leaves these out too (compute-visible-worktrees.ts).
  const botListedWorktreeIdentities = useBotListedWorktreeIdentities()
  const needsWindowOwnership = !filterState.showSleepingWorkspaces || hidePoppedOutWorkspaces
  const windowOwnershipForPlan = needsWindowOwnership ? ownershipIndex : undefined
  const thisWindowKeyForPlan = needsWindowOwnership ? thisWindowKey : undefined
  const planned = useMemo(
    () =>
      planSidebarFeedRows(domains, index, catalog, view, rankedIds, {
        forcedVisibleWorktreeIds: args.agentSendTargetWorktreeId
          ? [args.agentSendTargetWorktreeId]
          : undefined,
        botListedWorktreeIdentities,
        importedWorktreesByRepo,
        newExternalWorktreesInboxByRepo,
        projectWindowScope: args.projectWindowScope,
        windowOwnership: windowOwnershipForPlan,
        thisWindowKey: thisWindowKeyForPlan,
        hidePoppedOutWorkspaces
      }),
    [
      domains,
      index,
      catalog,
      view,
      rankedIds,
      args.agentSendTargetWorktreeId,
      botListedWorktreeIdentities,
      importedWorktreesByRepo,
      newExternalWorktreesInboxByRepo,
      args.projectWindowScope,
      windowOwnershipForPlan,
      thisWindowKeyForPlan,
      hidePoppedOutWorkspaces
    ]
  )

  const worktreeByIdentity = useMemo(
    () => indexWorktreesByIdentity(args.allWorktrees),
    [args.allWorktrees]
  )
  const folderByKey = useMemo(
    () => indexFoldersByKey(args.folderWorkspaces, args.projectGroups),
    [args.folderWorkspaces, args.projectGroups]
  )
  const visibleWorktrees = useReusedArrayIdentity(
    useMemo(
      () =>
        planned.visibleWorktrees.length === 0 || worktreeByIdentity.size === 0
          ? [...planned.visibleWorktrees]
          : planned.visibleWorktrees.map((worktree) =>
              windowRecordOf(worktreeByIdentity, worktree)
            ),
      [planned.visibleWorktrees, worktreeByIdentity]
    )
  )
  const visibleFolderWorkspacesForRows = useReusedArrayIdentity(
    useMemo(
      () =>
        planned.visibleFolderWorkspaces.length === 0 || folderByKey.size === 0
          ? [...planned.visibleFolderWorkspaces]
          : planned.visibleFolderWorkspaces.map((folder) =>
              windowFolderRecordOf(folderByKey, folder)
            ),
      [planned.visibleFolderWorkspaces, folderByKey]
    )
  )

  const {
    groups: effectiveCollapsedGroups,
    activePreserve,
    chromeCollapsedGroups
  } = useEffectiveCollapsedGroups({
    occurrencePlan: planned.plan.occurrencePlan,
    hostScopedGroups: planned.hostScoped,
    collapsedGroups: args.collapsedGroups,
    agentSendTargetWorktreeId: args.agentSendTargetWorktreeId,
    activeWorktreeId: args.activeWorktreeId,
    groupBy,
    pinnedDisplayPolicy: args.pinnedDisplayPolicy,
    worktrees: planned.visibleWorktrees,
    visibleWorktrees: planned.visibleWorktrees,
    filterRepoIds: filterState.filterRepoIds,
    repoMap: index.repoMap,
    worktreeMap: planned.worktreeMap,
    worktreeLineageById: planned.lineageById,
    prCache: args.prCache,
    workspaceStatuses: args.workspaceStatuses,
    projectGroups: planned.visibleProjectGroups,
    projectGrouping: args.projectGrouping,
    folderWorkspaces: planned.visibleFolderWorkspaces,
    defaultHostId
  })
  const [hostDragActive, setHostDragActive] = useState(false)
  const rendered = useMemo(
    () => renderSidebarFeedRows(planned, view, effectiveCollapsedGroups, hostDragActive),
    [planned, view, effectiveCollapsedGroups, hostDragActive]
  )
  const sectionRows = useMemo(
    () => overlayWindowSectionRows(rendered.sectionRows, worktreeByIdentity, folderByKey),
    [rendered.sectionRows, worktreeByIdentity, folderByKey]
  )
  const allRepoIds = useMemo(() => repos.map((repo) => repo.id), [repos])
  const { orderedHostOptions } = planned
  const handleReorderHostSections = useCallback(
    (orderedVisibleHostIds: ExecutionHostId[]) =>
      setWorkspaceHostOrder(
        mergeDraggedHostSectionOrder(
          orderedVisibleHostIds,
          workspaceHostOrder,
          orderedHostOptions.map((host) => host.id)
        )
      ),
    [orderedHostOptions, setWorkspaceHostOrder, workspaceHostOrder]
  )

  return {
    visibleWorktrees,
    visibleScope: {
      visibleReposForRows,
      visibleProjectGroupsForRows: planned.visibleProjectGroups,
      visibleFolderWorkspacesForRows
    },
    externalWorktreeCards,
    rowModel: {
      occurrencePlan: planned.plan.occurrencePlan,
      hostOptions: planned.orderedHostOptions,
      activePreserve,
      effectiveCollapsedGroups,
      chromeCollapsedGroups,
      rows: rendered.rows,
      sectionRows,
      allRepoIds,
      placeholderRepoIds: planned.placeholderRepoIds,
      handleReorderHostSections,
      setHostDragActive
    }
  }
}
