import type { AppState } from '@/store/types'
import { selectFocusedChatTab, selectFocusedTerminalTab } from '@/lib/native-chat-session-surface'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'

/** Session-scoped dock key for a terminal session tab. */
export function terminalSessionDockKey(terminalTabId: string): string {
  return `terminal:${terminalTabId}`
}

/**
 * The dock session key of the focused chat or terminal session in the active tab group.
 * Null when no dock-owning session holds focus.
 */
export function focusedChatDockSessionKey(state: AppState): string | null {
  if (state.activeView === 'new-session') {
    return 'new-session'
  }
  if (state.activeView !== 'terminal') {
    return null
  }
  const chatTab = selectFocusedChatTab(state, state.activeWorktreeId)
  if (chatTab) {
    return `${structuredAgentSessionOwnerForTab(state, chatTab)}:${chatTab.entityId}`
  }
  const terminalTab = selectFocusedTerminalTab(state, state.activeWorktreeId)
  return terminalTab ? terminalSessionDockKey(terminalTab.entityId) : null
}
