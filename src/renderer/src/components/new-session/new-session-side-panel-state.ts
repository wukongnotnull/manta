import { useSyncExternalStore, type SetStateAction } from 'react'
import {
  DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE,
  type NativeChatSidePanelState
} from '@/components/native-chat/side-panel/native-chat-side-panel-state'
import { offerNativeChatSidePanelHandoff } from '@/components/native-chat/side-panel/native-chat-side-panel-handoff'

let state: NativeChatSidePanelState = DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function read(): NativeChatSidePanelState {
  return state
}

export function setNewSessionSidePanelState(
  action: SetStateAction<NativeChatSidePanelState>
): void {
  const next = typeof action === 'function' ? action(state) : action
  if (Object.is(next, state)) {
    return
  }
  state = next
  emit()
}

export function handoffNewSessionSidePanelState(): void {
  offerNativeChatSidePanelHandoff(state)
}

export function resetNewSessionSidePanelState(): void {
  setNewSessionSidePanelState(DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE)
}

export function useNewSessionSidePanelState(): [
  NativeChatSidePanelState,
  (action: SetStateAction<NativeChatSidePanelState>) => void
] {
  return [useSyncExternalStore(subscribe, read, read), setNewSessionSidePanelState]
}
