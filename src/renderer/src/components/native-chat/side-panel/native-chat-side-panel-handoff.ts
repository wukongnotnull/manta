import type { NativeChatSidePanelState } from './native-chat-side-panel-state'

const HANDOFF_MAX_AGE_MS = 10 * 60 * 1000

let handoff: { state: NativeChatSidePanelState; launchedAt: number } | null = null

export function offerNativeChatSidePanelHandoff(state: NativeChatSidePanelState): void {
  if (!state.open && state.tabs.length === 0) {
    return
  }
  handoff = { state, launchedAt: Date.now() }
}

export function takeNativeChatSidePanelHandoff(
  tabCreatedAt: number,
  now = Date.now()
): NativeChatSidePanelState | null {
  if (!handoff) {
    return null
  }
  if (now - handoff.launchedAt > HANDOFF_MAX_AGE_MS) {
    handoff = null
    return null
  }
  if (tabCreatedAt < handoff.launchedAt) {
    return null
  }
  const state = handoff.state
  handoff = null
  return state
}

export function clearNativeChatSidePanelHandoff(): void {
  handoff = null
}
