import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import { useAppStateView } from '@/store/retained-views/app-state-view'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { compareWorktreeAgentRowsForSort } from '../../workspace-card/activity/worktree-agent-row-order'

const EMPTY_ROWS: readonly DashboardAgentRow[] = []

export function useProjectSessionRows(
  worktrees: readonly Worktree[]
): readonly DashboardAgentRow[] {
  const store = useAppStateView()
  const projection = useStore(store, (state) => state.agentStatusByPaneKey.projection)
  const sortBy = useAppStoreKey('sortBy')
  const sortDirection = useAppStoreKey('sortDirection')
  const ids = useMemo(() => worktrees.map((worktree) => worktree.id), [worktrees])
  const cache = useRef<{
    lists: DashboardAgentRow[][]
    sortBy: WorkspaceSortBy
    sortDirection: WorkspaceSortDirection
    rows: readonly DashboardAgentRow[]
  }>({
    lists: [],
    sortBy,
    sortDirection,
    rows: EMPTY_ROWS
  })
  const subscribe = useCallback(
    (listener: () => void) => {
      const unsubscribes = ids.map((id) => projection.subscribe(`list\0${id}`, listener))
      return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
    },
    [ids, projection]
  )
  const snapshot = useCallback(() => {
    const lists = ids.map((id) => projection.list(id))
    const previous = cache.current
    if (
      previous.sortBy === sortBy &&
      previous.sortDirection === sortDirection &&
      lists.length === previous.lists.length &&
      lists.every((list, index) => list === previous.lists[index])
    ) {
      return previous.rows
    }
    const rows = lists
      .flat()
      .filter((row) => (row.lineage?.depth ?? 0) === 0)
      .sort((left, right) => compareWorktreeAgentRowsForSort(left, right, sortBy, sortDirection))
    cache.current = { lists, sortBy, sortDirection, rows: rows.length > 0 ? rows : EMPTY_ROWS }
    return cache.current.rows
  }, [ids, projection, sortBy, sortDirection])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
