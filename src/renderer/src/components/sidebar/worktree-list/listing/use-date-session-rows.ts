import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { useAppStateView } from '@/store/retained-views/app-state-view'
import type { FolderWorkspace } from '../../../../../../shared/folder-workspaces/folder-workspace-types'
import { folderWorkspaceToWorktree } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { RenderRow } from './render-row'
import { useProjectSessionRows } from './project-session-rows'
import { preserveActiveWorktreeInCollapsedRows } from './active-worktree-collapse-preserve'
import { buildDateSessionRows, buildStatusSessionRows } from './session-group-rows'

export {
  buildDateSessionRows,
  buildStatusSessionRows,
  getSessionRowDateGroupKey,
  getSessionRowStatusGroupId,
  getSessionRowStatusGroupKey
} from './session-group-rows'

const EMPTY_ROWS: RenderRow[] = []
const EMPTY_SESSION_ROWS: readonly DashboardAgentRow[] = []
const NOOP_UNSUBSCRIBE = (): void => {}

function useVisibleRootSessionRows(args: {
  active: boolean
  worktrees: readonly Worktree[]
  folderWorkspaces: readonly FolderWorkspace[]
}): { allWorktrees: readonly Worktree[]; sessionRows: readonly DashboardAgentRow[] } {
  const { active, worktrees, folderWorkspaces } = args
  const store = useAppStateView()
  const projection = useStore(store, (state) => state.agentStatusByPaneKey.projection)
  const allWorktrees = useMemo(() => {
    if (!active) {
      return []
    }
    if (folderWorkspaces.length === 0) {
      return worktrees
    }
    return [...worktrees, ...folderWorkspaces.map(folderWorkspaceToWorktree)]
  }, [active, worktrees, folderWorkspaces])
  const ids = useMemo(() => allWorktrees.map((worktree) => worktree.id), [allWorktrees])
  const cache = useRef<{ lists: DashboardAgentRow[][]; rows: readonly DashboardAgentRow[] }>({
    lists: [],
    rows: EMPTY_SESSION_ROWS
  })
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!active || ids.length === 0) {
        return NOOP_UNSUBSCRIBE
      }
      const unsubscribes = ids.map((id) => projection.subscribe(`list\0${id}`, listener))
      return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
    },
    [active, ids, projection]
  )
  const snapshot = useCallback(() => {
    if (!active || ids.length === 0) {
      return EMPTY_SESSION_ROWS
    }
    const lists = ids.map((id) => projection.list(id))
    const previous = cache.current
    if (
      lists.length === previous.lists.length &&
      lists.every((list, index) => list === previous.lists[index])
    ) {
      return previous.rows
    }
    const seen = new Set<string>()
    const rows: DashboardAgentRow[] = []
    for (const list of lists) {
      for (const row of list) {
        if ((row.lineage?.depth ?? 0) !== 0 || seen.has(row.paneKey)) {
          continue
        }
        seen.add(row.paneKey)
        rows.push(row)
      }
    }
    cache.current = { lists, rows: rows.length > 0 ? rows : EMPTY_SESSION_ROWS }
    return cache.current.rows
  }, [active, ids, projection])
  const sessionRows = useSyncExternalStore(subscribe, snapshot, snapshot)
  return { allWorktrees, sessionRows }
}

export function useSidebarSessionDisplayRows(args: {
  groupBy: WorktreeGroupBy
  markedSectionRows: RenderRow[]
  projectCollapseKeys: string[]
  worktrees: readonly Worktree[]
  folderWorkspaces: readonly FolderWorkspace[]
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
  activePreserve?: {
    pathKeys: ReadonlySet<string>
    hiddenKeys: ReadonlySet<string>
    activeIdentity: string
  } | null
}): { rows: RenderRow[]; collapseKeys: string[]; emptySessions: boolean } {
  const { groupBy, repoMap, collapsedGroups, sortBy, sortDirection, worktrees, folderWorkspaces } =
    args
  const isSessionGroupMode = groupBy === 'date' || groupBy === 'workspace-status'
  const projectSessionRows = useProjectSessionRows(args.markedSectionRows, groupBy, collapsedGroups)
  const { allWorktrees, sessionRows } = useVisibleRootSessionRows({
    active: isSessionGroupMode,
    worktrees,
    folderWorkspaces
  })
  const groupedSessionRows = useMemo(() => {
    if (groupBy === 'date') {
      return buildDateSessionRows({
        worktrees: allWorktrees,
        sessionRows,
        repoMap,
        collapsedGroups,
        sortBy,
        sortDirection
      })
    }
    if (groupBy === 'workspace-status') {
      return buildStatusSessionRows({
        worktrees: allWorktrees,
        sessionRows,
        repoMap,
        collapsedGroups,
        sortBy,
        sortDirection
      })
    }
    return EMPTY_ROWS
  }, [groupBy, allWorktrees, sessionRows, repoMap, collapsedGroups, sortBy, sortDirection])
  const baseRows = isSessionGroupMode ? groupedSessionRows : projectSessionRows
  const rows = useMemo(() => {
    const preserve = args.activePreserve
    if (!preserve) {
      return baseRows
    }
    return preserveActiveWorktreeInCollapsedRows({
      rows: baseRows,
      hiddenKeys: preserve.hiddenKeys,
      pathKeys: preserve.pathKeys,
      activeIdentity: preserve.activeIdentity
    })
  }, [baseRows, args.activePreserve])
  const collapseKeys = useMemo(
    () =>
      isSessionGroupMode
        ? groupedSessionRows
            .filter((row) => row.type === 'header')
            .map((row) => row.collapseKey ?? row.key)
        : args.projectCollapseKeys,
    [isSessionGroupMode, groupedSessionRows, args.projectCollapseKeys]
  )
  return { rows, collapseKeys, emptySessions: isSessionGroupMode && rows.length === 0 }
}
