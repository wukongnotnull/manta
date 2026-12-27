import { useAppStore } from '@/store'
import { isUnfocusedSplitColumn, selectSplitColumns } from './workspace-split-selectors'

/** A press or focus inside a pane: focuses its group, and its workspace when that is another split column. */
export function focusWorkspacePane(worktreeId: string, groupId: string): void {
  const state = useAppStore.getState()
  state.focusGroup(worktreeId, groupId)
  if (!isUnfocusedSplitColumn(state, worktreeId)) {
    return
  }
  const column = selectSplitColumns(state).find((entry) => entry.workspaceId === worktreeId)
  // A focus change is not a wake: exited or sleeping terminals in the column stay as they are.
  state.setActiveWorktree(worktreeId, column?.hostId ?? undefined, { skipActivationSpawn: true })
}
