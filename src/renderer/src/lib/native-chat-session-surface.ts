import { selectVisibleAppView } from '@/lib/workspace/visible-app-view'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../shared/workspace-layout/tab-groups/tab-types'
import { isStructuredTab } from '../../../shared/agent-session/view/structured-agent-session-tab'

type FocusedTabState = Pick<
  AppState,
  'groupsByWorktree' | 'activeGroupIdByWorktree' | 'unifiedTabsByWorktree'
>

/** The tab the workspace's focused tab group shows. */
export function selectFocusedTab(state: FocusedTabState, worktreeId: string | null): Tab | null {
  if (!worktreeId) {
    return null
  }
  const groups = state.groupsByWorktree[worktreeId]
  const groupId = state.activeGroupIdByWorktree[worktreeId] ?? groups?.[0]?.id
  const tabId = groups?.find((group) => group.id === groupId)?.activeTabId
  return (tabId && state.unifiedTabsByWorktree[worktreeId]?.find((t) => t.id === tabId)) || null
}

/** The native chat in the workspace's focused tab group, if that group shows one. */
export function selectFocusedChatTab(
  state: FocusedTabState,
  worktreeId: string | null
): Tab | null {
  const tab = selectFocusedTab(state, worktreeId)
  return tab && isStructuredTab(tab) ? tab : null
}

/** The terminal session in the workspace's focused tab group, if that group shows one. */
export function selectFocusedTerminalTab(
  state: FocusedTabState,
  worktreeId: string | null
): Tab | null {
  const tab = selectFocusedTab(state, worktreeId)
  return tab && tab.contentType === 'terminal' ? tab : null
}

/** Session and new-session pages (chat and terminal sessions), where the dock panel replaces the right sidebar. */
export function isNativeChatSessionSurface(
  state: AppState,
  view = selectVisibleAppView(state)
): boolean {
  return (
    view === 'new-session' ||
    (view === 'terminal' &&
      (selectFocusedChatTab(state, state.activeWorktreeId) !== null ||
        selectFocusedTerminalTab(state, state.activeWorktreeId) !== null))
  )
}
