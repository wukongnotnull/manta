import type { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { selectVisibleAppView, type visibleAppViewKeys } from '@/lib/workspace/visible-app-view'
import type { AppState } from '@/store/types'
import {
  selectFocusedTab,
  selectFocusedChatTab,
  selectFocusedTerminalTab
} from '@/lib/native-chat-session-surface'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'

/** Session-scoped dock key for a terminal session tab. */
export function terminalSessionDockKey(terminalTabId: string): string {
  return `terminal:${terminalTabId}`
}

/**
 * The dock session key of the focused chat or terminal session in the active tab group.
 * Null when no dock-owning session holds focus.
 */
export function focusedChatDockSessionKey(
  state: Parameters<typeof selectFocusedTab>[0] &
    Pick<AppState, (typeof visibleAppViewKeys)[number] | (typeof workspaceOwnerKeys)[number]>,
  activeView = selectVisibleAppView(state)
): string | null {
  if (activeView === 'new-session') {
    return 'new-session'
  }
  if (activeView !== 'terminal') {
    return null
  }
  const tab = selectFocusedTab(state, state.activeWorktreeId)
  if (tab?.contentType === 'room') {
    return `room:${tab.entityId}`
  }
  const chatTab = selectFocusedChatTab(state, state.activeWorktreeId)
  if (chatTab) {
    return `${structuredAgentSessionOwnerForTab(state, chatTab)}:${chatTab.entityId}`
  }
  const terminalTab = selectFocusedTerminalTab(state, state.activeWorktreeId)
  return terminalTab ? terminalSessionDockKey(terminalTab.entityId) : null
}
