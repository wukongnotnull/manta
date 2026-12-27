import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { focusSplitColumn } from './close-split-pane'
import { countPanesAcross, selectExpandedGroupId } from './workspace-split-selectors'
import {
  neighborSplitColumn,
  removeSplitColumn,
  resizeSplitColumnForPanes,
  syncSplit
} from './workspace-split-state'

/** Keeps the columns true to the active workspace, and drops workspaces that are gone or have no tabs left. */
export function useWorkspaceSplitSync(workspaceIds: ReadonlySet<string>): void {
  const split = useAppStoreKey('workspaceSplit')
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  const focusedGroupId = useAppStoreKey('activeGroupIdByWorktree', (groups) =>
    activeWorktreeId ? groups[activeWorktreeId] : undefined
  )
  const emptiedIds = useAppStoreFields(['workspaceSplit', 'unifiedTabsByWorktree'], (state) =>
    state.workspaceSplit.columns
      .filter((column) => !state.unifiedTabsByWorktree[column.workspaceId]?.length)
      .map((column) => column.workspaceId)
      .join('\n')
  )

  const panesByColumn = useAppStoreFields(['workspaceSplit', 'layoutByWorktree'], (state) =>
    state.workspaceSplit.columns
      .map((column) => countPanesAcross(state.layoutByWorktree[column.workspaceId]))
      .join(',')
  )
  const knownPanes = useRef(new Map<string, number>())
  useEffect(() => {
    const { columns } = useAppStore.getState().workspaceSplit
    const counts = panesByColumn.split(',').map(Number)
    const next = new Map(columns.map((column, index) => [column.workspaceId, counts[index] ?? 1]))
    for (const [workspaceId, panes] of next) {
      const previous = knownPanes.current.get(workspaceId)
      if (previous !== undefined && previous !== panes) {
        appStoreActions.updateWorkspaceSplit((current) =>
          resizeSplitColumnForPanes(current, workspaceId, previous, panes)
        )
      }
    }
    knownPanes.current = next
  }, [panesByColumn, split])

  useEffect(() => {
    const state = useAppStore.getState()
    const isLive = (id: string): boolean =>
      // The active workspace can show an empty landing; closing its last tab deselects it.
      workspaceIds.has(id) && (id === activeWorktreeId || !emptiedIds.split('\n').includes(id))
    const focused = split.focusedWorkspaceId
    if (
      focused &&
      split.columns.length > 1 &&
      !isLive(focused) &&
      (activeWorktreeId === null || activeWorktreeId === focused)
    ) {
      const neighbor = neighborSplitColumn(split, focused)
      if (neighbor) {
        focusSplitColumn(neighbor)
      }
      state.updateWorkspaceSplit((current) => removeSplitColumn(current, focused))
      return
    }
    state.updateWorkspaceSplit((current) =>
      syncSplit(
        current,
        activeWorktreeId
          ? { workspaceId: activeWorktreeId, hostId: state.activeWorkspaceExecutionHostId }
          : null,
        isLive
      )
    )
    // Focusing another pane, from the sidebar say, brings the hidden ones back.
    if (
      activeWorktreeId &&
      split.expandedGroupId &&
      (split.expandedGroupId !== focusedGroupId || selectExpandedGroupId(state) === null)
    ) {
      state.updateWorkspaceSplit((current) => ({ ...current, expandedGroupId: null }))
    }
  }, [activeWorktreeId, emptiedIds, focusedGroupId, split, workspaceIds])
}
