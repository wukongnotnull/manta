import type { AppState } from '@/store/types'
import type {
  TabGroup,
  TabGroupLayoutNode
} from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { resolveSplitColumns, type WorkspaceSplitColumn } from './workspace-split-state'

export type WorkspaceSplitState = Pick<
  AppState,
  'workspaceSplit' | 'activeWorktreeId' | 'activeWorkspaceExecutionHostId'
>
export const WORKSPACE_SPLIT_KEYS = [
  'workspaceSplit',
  'activeWorktreeId',
  'activeWorkspaceExecutionHostId'
] as const

export function selectSplitColumns(state: WorkspaceSplitState): readonly WorkspaceSplitColumn[] {
  // Stores built for tests and retained snapshots can predate the slice.
  return state.workspaceSplit
    ? resolveSplitColumns(
        state.workspaceSplit,
        state.activeWorktreeId
          ? { workspaceId: state.activeWorktreeId, hostId: state.activeWorkspaceExecutionHostId }
          : null
      )
    : []
}

/** Workspaces the main window shows, in column order: every split column, or just the active one. */
export function selectVisibleWorkspaceIds(state: WorkspaceSplitState): readonly string[] {
  const columns = selectSplitColumns(state)
  if (columns.length > 0) {
    return columns.map((column) => column.workspaceId)
  }
  return state.activeWorktreeId ? [state.activeWorktreeId] : []
}

export function isSplitColumn(state: WorkspaceSplitState, workspaceId: string): boolean {
  return selectSplitColumns(state).some((column) => column.workspaceId === workspaceId)
}

/** Shown beside the active workspace, so none of its panes holds the focus. */
export function isUnfocusedSplitColumn(state: WorkspaceSplitState, workspaceId: string): boolean {
  return state.activeWorktreeId !== workspaceId && isSplitColumn(state, workspaceId)
}

/** The workspace's focused pane, or undefined while another split column holds the focus. */
export function selectFocusedGroupId(
  state: WorkspaceSplitState & Pick<AppState, 'activeGroupIdByWorktree'>,
  workspaceId: string
): string | undefined {
  return isUnfocusedSplitColumn(state, workspaceId)
    ? undefined
    : state.activeGroupIdByWorktree[workspaceId]
}

/** Whether the workspace's panes share the window with others, in its own layout or in other columns. */
export function hasSplitPanes(
  state: WorkspaceSplitState & Pick<AppState, 'groupsByWorktree'>,
  workspaceId: string
): boolean {
  return (state.groupsByWorktree[workspaceId]?.length ?? 0) > 1 || isSplitColumn(state, workspaceId)
}

/** The pane filling the row, if it still exists where the user is. */
export function selectExpandedGroupId(
  state: WorkspaceSplitState & Pick<AppState, 'groupsByWorktree'>
): string | null {
  const expanded = state.workspaceSplit?.expandedGroupId ?? null
  const active = state.activeWorktreeId
  return expanded &&
    active &&
    state.groupsByWorktree[active]?.some((group) => group.id === expanded)
    ? expanded
    : null
}

/** Panes a layer may draw: only the expanded one while its workspace has it. */
export function shownGroups(
  groups: readonly TabGroup[],
  expandedGroupId: string | null
): readonly TabGroup[] {
  const expanded = expandedGroupId && groups.find((group) => group.id === expandedGroupId)
  return expanded ? [expanded] : groups
}

/** How many panes the layout sets side by side at its widest. */
export function countPanesAcross(layout: TabGroupLayoutNode | null | undefined): number {
  if (!layout || layout.type === 'leaf') {
    return 1
  }
  const first = countPanesAcross(layout.first)
  const second = countPanesAcross(layout.second)
  return layout.direction === 'horizontal' ? first + second : Math.max(first, second)
}

export function countSplitPanes(
  state: WorkspaceSplitState & Pick<AppState, 'groupsByWorktree'>
): number {
  return selectVisibleWorkspaceIds(state).reduce(
    (count, id) => count + Math.max(1, state.groupsByWorktree[id]?.length ?? 0),
    0
  )
}

export function isTabShownInSplit(
  state: WorkspaceSplitState & Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree'>,
  workspaceId: string,
  tabId: string
): boolean {
  if (
    !selectVisibleWorkspaceIds(state).includes(workspaceId) ||
    !hasSplitPanes(state, workspaceId)
  ) {
    return false
  }
  const tab = state.unifiedTabsByWorktree[workspaceId]?.find(
    (candidate) => candidate.id === tabId || candidate.entityId === tabId
  )
  return Boolean(
    tab &&
    state.groupsByWorktree[workspaceId]?.some(
      (group) => group.id === tab.groupId && group.activeTabId === tab.id
    )
  )
}
