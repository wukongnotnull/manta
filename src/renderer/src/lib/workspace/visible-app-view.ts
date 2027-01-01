import type { AppState } from '@/store/types'
import { selectWorktreeCreationSurfaceShown } from './creation/worktree-creation-surface'
import { isBotWindow, isSingleWorkspaceWindow } from './ownership/window-ownership-identity'

export const visibleAppViewKeys = [
  'activeView',
  'activeWorktreeId',
  'activePendingCreationId',
  'pendingWorktreeCreations'
] as const

// A temporarily empty workspace must not overwrite the view being restored.
export function selectVisibleAppView(
  state: Pick<AppState, (typeof visibleAppViewKeys)[number]>
): AppState['activeView'] {
  if (
    state.activeView === 'terminal' &&
    state.activeWorktreeId === null &&
    !selectWorktreeCreationSurfaceShown(state) &&
    !isSingleWorkspaceWindow() &&
    !isBotWindow()
  ) {
    return 'new-session'
  }
  return state.activeView
}
