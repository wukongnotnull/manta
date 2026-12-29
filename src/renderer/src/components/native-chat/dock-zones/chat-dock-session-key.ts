import type { AppState } from '@/store/types'
import { selectFocusedChatTab } from '@/lib/native-chat-session-surface'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'

/**
 * The host-qualified conversation key of the chat in the focused tab group, matching the keys
 * NativeChatViewTabContext carries. Null when no chat holds the focus.
 */
export function focusedChatDockSessionKey(state: AppState): string | null {
  if (state.activeView === 'new-session') {
    return 'new-session'
  }
  const tab = selectFocusedChatTab(state, state.activeWorktreeId)
  if (!tab) {
    // Terminal workspaces host the same dock surface keyed by workspace.
    return state.activeView === 'terminal' && state.activeWorktreeId
      ? `terminal-workspace:${state.activeWorktreeId}`
      : null
  }
  return `${structuredAgentSessionOwnerForTab(state, tab)}:${tab.entityId}`
}
