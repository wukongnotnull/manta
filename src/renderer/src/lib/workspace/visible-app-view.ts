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

// Settings owns commands and focus while the page underneath keeps rendering.
export const pageViewKeys = ['activeView', 'previousViewBeforeSettings'] as const

export function selectPageView(state: Pick<AppState, (typeof pageViewKeys)[number]>) {
  return state.activeView === 'settings' ? state.previousViewBeforeSettings : state.activeView
}

export const visiblePageKeys = [...visibleAppViewKeys, 'previousViewBeforeSettings'] as const

type PageState = Pick<AppState, (typeof visiblePageKeys)[number]>

function pageState(state: PageState) {
  return {
    activeView: selectPageView(state),
    activeWorktreeId: state.activeWorktreeId,
    activePendingCreationId: state.activePendingCreationId,
    pendingWorktreeCreations: state.pendingWorktreeCreations
  }
}

export function selectVisiblePage(state: PageState) {
  return selectVisibleAppView(pageState(state))
}

export function selectPageCreationShown(state: PageState): boolean {
  return selectWorktreeCreationSurfaceShown(pageState(state))
}
