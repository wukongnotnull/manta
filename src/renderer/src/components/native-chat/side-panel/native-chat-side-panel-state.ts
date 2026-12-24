import { useCallback, useContext, useEffect } from 'react'
import {
  NativeChatViewTabContext,
  readNativeChatViewMemory,
  useNativeChatViewState,
  writeNativeChatViewMemory
} from '../pane/ownership/native-chat-view-memory'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { takeNativeChatSidePanelHandoff } from './native-chat-side-panel-handoff'

export const NATIVE_CHAT_SIDE_PANEL_KINDS = [
  'changes',
  'browser',
  'files',
  'terminal',
  'side-chat',
  'background-tasks'
] as const

export type NativeChatSidePanelKind = (typeof NATIVE_CHAT_SIDE_PANEL_KINDS)[number]

export type NativeChatSidePanelTab = {
  id: string
  kind: NativeChatSidePanelKind
}

export type NativeChatSidePanelState = {
  open: boolean
  tabs: readonly NativeChatSidePanelTab[]
  activeTabId: string | null
  width: number
  expanded: boolean
}

export const DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE: NativeChatSidePanelState = {
  open: false,
  tabs: [],
  activeTabId: null,
  width: 380,
  expanded: false
}

export function sidePanelTabId(kind: NativeChatSidePanelKind): string {
  return kind
}

export function openNativeChatSidePanelKind(
  state: NativeChatSidePanelState,
  kind: NativeChatSidePanelKind
): NativeChatSidePanelState {
  const id = sidePanelTabId(kind)
  return {
    ...state,
    open: true,
    tabs: state.tabs.some((tab) => tab.id === id) ? state.tabs : [...state.tabs, { id, kind }],
    activeTabId: id
  }
}

export function closeNativeChatSidePanelTab(
  state: NativeChatSidePanelState,
  tabId: string
): NativeChatSidePanelState {
  const index = state.tabs.findIndex((tab) => tab.id === tabId)
  if (index === -1) {
    return state
  }
  const tabs = state.tabs.filter((tab) => tab.id !== tabId)
  const activeTabId =
    state.activeTabId === tabId
      ? (tabs[Math.min(index, tabs.length - 1)]?.id ?? null)
      : state.activeTabId
  return { ...state, tabs, activeTabId }
}

/** The panel belongs to the conversation shown in this chat tab, so parking or switching panes keeps it with that session. */
export function useNativeChatSidePanelState(): ReturnType<
  typeof useNativeChatViewState<NativeChatSidePanelState>
> {
  const viewTab = useContext(NativeChatViewTabContext)
  const conversation = viewTab?.conversation ?? 'unscoped'
  const key = `side-panel:${conversation}`
  const tabId = viewTab?.tabId
  const selectTabCreatedAt = useCallback(
    (tabs: readonly { id: string; createdAt: number }[] | undefined) =>
      tabs?.find((tab) => tab.id === tabId)?.createdAt,
    [tabId]
  )
  const tabCreatedAt = useAppStoreEntry(
    'unifiedTabsByWorktree',
    viewTab?.worktreeId ?? null,
    selectTabCreatedAt
  )
  useEffect(() => {
    if (!viewTab || tabCreatedAt === undefined) {
      return
    }
    if (readNativeChatViewMemory(viewTab, key) !== undefined) {
      return
    }
    const handedOff = takeNativeChatSidePanelHandoff(tabCreatedAt)
    if (handedOff) {
      writeNativeChatViewMemory(viewTab, key, handedOff)
    }
  }, [viewTab, key, tabCreatedAt])
  return useNativeChatViewState(key, DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE)
}

export function useNativeChatSidePanelOpen(): [boolean, (open: boolean) => void] {
  const [state, setState] = useNativeChatSidePanelState()
  return [
    state.open,
    (open) => {
      setState((current) => ({ ...current, open }))
    }
  ]
}
