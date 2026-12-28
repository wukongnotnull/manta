import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { useAppStateView } from '@/store/retained-views/app-state-view'
import type { FolderWorkspace } from '../../../../../../shared/folder-workspaces/folder-workspace-types'
import { folderWorkspaceToWorktree } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import {
  compareDateGroupKeys,
  getDateGroupKeyForActivity
} from '../../../../../../shared/sidebar-list/sections/date-groups'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  compareWorktreeAgentRowsForSort,
  getWorktreeAgentRowCreatedAt,
  getWorktreeAgentRowUpdatedAt
} from '../../workspace-card/activity/worktree-agent-row-order'
import type { RenderRow } from './render-row'
import { useProjectSessionRows } from './project-session-rows'

const EMPTY_ROWS: RenderRow[] = []
const EMPTY_SESSION_ROWS: readonly DashboardAgentRow[] = []
const NOOP_UNSUBSCRIBE = (): void => {}

export function getSessionRowDateGroupKey(
  row: DashboardAgentRow,
  worktree?: Pick<Worktree, 'lastActivityAt' | 'createdAt'>
): string {
  const updatedAt = getWorktreeAgentRowUpdatedAt(row)
  const createdAt = getWorktreeAgentRowCreatedAt(row)
  return getDateGroupKeyForActivity(
    updatedAt > 0 ? updatedAt : worktree?.lastActivityAt,
    createdAt > 0 ? createdAt : worktree?.createdAt
  )
}

export function buildDateSessionRows(args: {
  worktrees: readonly Worktree[]
  sessionRows: readonly DashboardAgentRow[]
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
}): RenderRow[] {
  const { worktrees, sessionRows, repoMap, collapsedGroups, sortBy, sortDirection } = args
  if (sessionRows.length === 0) {
    return EMPTY_ROWS
  }
  const worktreeById = new Map(worktrees.map((worktree) => [worktree.id, worktree]))
  const byDate = new Map<string, DashboardAgentRow[]>()
  for (const row of sessionRows) {
    const worktree = worktreeById.get(row.tab.worktreeId)
    if (!worktree) {
      continue
    }
    const key = getSessionRowDateGroupKey(row, worktree)
    const bucket = byDate.get(key)
    if (bucket) {
      bucket.push(row)
    } else {
      byDate.set(key, [row])
    }
  }
  const result: RenderRow[] = []
  for (const dateKey of [...byDate.keys()].sort(compareDateGroupKeys)) {
    const groupRows = byDate
      .get(dateKey)!
      .toSorted((left, right) =>
        compareWorktreeAgentRowsForSort(left, right, sortBy, sortDirection)
      )
    const groupWorktrees: Worktree[] = []
    const seenWorktreeIds = new Set<string>()
    for (const row of groupRows) {
      if (seenWorktreeIds.has(row.tab.worktreeId)) {
        continue
      }
      const worktree = worktreeById.get(row.tab.worktreeId)
      if (worktree) {
        seenWorktreeIds.add(worktree.id)
        groupWorktrees.push(worktree)
      }
    }
    if (groupWorktrees.length === 0) {
      continue
    }
    result.push({
      type: 'header',
      key: dateKey,
      count: groupRows.length,
      icon: { kind: 'date' },
      worktreeIds: groupWorktrees.map((worktree) => worktree.id)
    })
    if (!collapsedGroups.has(dateKey)) {
      const lead = groupWorktrees[0]
      result.push({
        type: 'item',
        rowKey: `date-sessions:${dateKey}`,
        sectionKey: dateKey,
        worktree: lead,
        repo: repoMap.get(lead.repoId),
        depth: 0,
        groupDepth: 0,
        isLastLineageChild: false,
        lineageChildCount: 0,
        projectSessionWorktrees: groupWorktrees,
        projectSessionPaneKeys: groupRows.map((row) => row.paneKey)
      })
    }
  }
  return result
}

export function useDateSessionRows(args: {
  groupBy: WorktreeGroupBy
  worktrees: readonly Worktree[]
  folderWorkspaces: readonly FolderWorkspace[]
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
}): RenderRow[] {
  const { groupBy, worktrees, folderWorkspaces, repoMap, collapsedGroups, sortBy, sortDirection } =
    args
  const active = groupBy === 'date'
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
  return useMemo(
    () =>
      active
        ? buildDateSessionRows({
            worktrees: allWorktrees,
            sessionRows,
            repoMap,
            collapsedGroups,
            sortBy,
            sortDirection
          })
        : EMPTY_ROWS,
    [active, allWorktrees, sessionRows, repoMap, collapsedGroups, sortBy, sortDirection]
  )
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
}): { rows: RenderRow[]; collapseKeys: string[] } {
  const projectSessionRows = useProjectSessionRows(args.markedSectionRows, args.groupBy)
  const dateSessionRows = useDateSessionRows(args)
  const rows = args.groupBy === 'date' ? dateSessionRows : projectSessionRows
  const collapseKeys = useMemo(
    () =>
      args.groupBy === 'date'
        ? dateSessionRows
            .filter((row) => row.type === 'header')
            .map((row) => row.collapseKey ?? row.key)
        : args.projectCollapseKeys,
    [args.groupBy, dateSessionRows, args.projectCollapseKeys]
  )
  return { rows, collapseKeys }
}
