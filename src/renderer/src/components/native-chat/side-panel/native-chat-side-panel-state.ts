import { useSyncExternalStore, type SetStateAction } from 'react'

export const NATIVE_CHAT_SIDE_PANEL_KINDS = [
  'changes',
  'browser',
  'emulator',
  'files',
  'markdown',
  'terminal',
  'side-chat',
  'background-tasks'
] as const

export type NativeChatSidePanelKind = (typeof NATIVE_CHAT_SIDE_PANEL_KINDS)[number]

/** The tools that work today, in launcher order; the rest stay out of menus until they land. */
export const NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS: readonly NativeChatSidePanelKind[] =
  NATIVE_CHAT_SIDE_PANEL_KINDS.filter(
    (kind) =>
      kind === 'changes' ||
      kind === 'browser' ||
      kind === 'emulator' ||
      kind === 'files' ||
      kind === 'markdown' ||
      kind === 'terminal' ||
      kind === 'side-chat' ||
      kind === 'background-tasks'
  )

export type NativeChatSidePanelTab = {
  id: string
  kind: NativeChatSidePanelKind
}

export type NativeChatSidePanelState = {
  open: boolean
  tabs: readonly NativeChatSidePanelTab[]
  selectedTabId: string | null
  /** Null keeps the default share of the session row; a number is a width the user dragged. */
  width: number | null
  expanded: boolean
}

export const NATIVE_CHAT_SIDE_PANEL_MIN_WIDTH = 280
/** Room the conversation keeps beside a dragged panel. */
export const NATIVE_CHAT_SIDE_PANEL_RESERVED_WIDTH = 640

export const DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE: NativeChatSidePanelState = {
  open: false,
  tabs: [],
  selectedTabId: null,
  width: null,
  expanded: false
}

export function sidePanelTabId(kind: NativeChatSidePanelKind): string {
  return kind
}

export function clampNativeChatSidePanelWidth(width: number, viewportWidth: number): number {
  const max = Math.max(
    NATIVE_CHAT_SIDE_PANEL_MIN_WIDTH,
    viewportWidth - NATIVE_CHAT_SIDE_PANEL_RESERVED_WIDTH
  )
  return Math.round(Math.max(NATIVE_CHAT_SIDE_PANEL_MIN_WIDTH, Math.min(width, max)))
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
    selectedTabId: id
  }
}

/** Shortcut behavior: show the tool, or hide the panel when that tool is already in front. */
export function toggleNativeChatSidePanelKind(
  state: NativeChatSidePanelState,
  kind: NativeChatSidePanelKind
): NativeChatSidePanelState {
  return state.open && state.selectedTabId === sidePanelTabId(kind)
    ? { ...state, open: false }
    : openNativeChatSidePanelKind(state, kind)
}

export function selectNativeChatSidePanelTab(
  state: NativeChatSidePanelState,
  tabId: string
): NativeChatSidePanelState {
  if (state.selectedTabId === tabId || !state.tabs.some((tab) => tab.id === tabId)) {
    return state
  }
  return { ...state, selectedTabId: tabId }
}

/** Closing the active tab focuses the last remaining tab, as the prototype does. */
export function closeNativeChatSidePanelTab(
  state: NativeChatSidePanelState,
  tabId: string
): NativeChatSidePanelState {
  if (!state.tabs.some((tab) => tab.id === tabId)) {
    return state
  }
  const tabs = state.tabs.filter((tab) => tab.id !== tabId)
  const selectedTabId =
    state.selectedTabId === tabId ? (tabs.at(-1)?.id ?? null) : state.selectedTabId
  return { ...state, tabs, selectedTabId }
}

export function closeOtherNativeChatSidePanelTabs(
  state: NativeChatSidePanelState,
  tabId: string
): NativeChatSidePanelState {
  const kept = state.tabs.filter((tab) => tab.id === tabId)
  return kept.length === 0 ? state : { ...state, tabs: kept, selectedTabId: tabId }
}

export function closeAllNativeChatSidePanelTabs(
  state: NativeChatSidePanelState
): NativeChatSidePanelState {
  return state.tabs.length === 0 ? state : { ...state, tabs: [], selectedTabId: null }
}

export function moveNativeChatSidePanelTab(
  state: NativeChatSidePanelState,
  tabId: string,
  delta: -1 | 1
): NativeChatSidePanelState {
  const index = state.tabs.findIndex((tab) => tab.id === tabId)
  const target = index + delta
  if (index === -1 || target < 0 || target >= state.tabs.length) {
    return state
  }
  const tabs = [...state.tabs]
  ;[tabs[index], tabs[target]] = [tabs[target], tabs[index]]
  return { ...state, tabs }
}

const STORAGE_KEY = 'manta.nativeChat.sidePanel.v1'

type PersistedSidePanel = { open: boolean; width: number | null }

function readPersisted(): PersistedSidePanel | null {
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) {
      return null
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the object check above narrows the persisted JSON for index access.
    const { open, width } = saved as Record<string, unknown>
    return {
      open: open === true,
      width:
        typeof width === 'number' && Number.isFinite(width) && width > 0 ? Math.round(width) : null
    }
  } catch {
    return null
  }
}

function writePersisted(next: PersistedSidePanel): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or unavailable; the panel still works for this window.
  }
}

let state: NativeChatSidePanelState | null = null
const listeners = new Set<() => void>()

function read(): NativeChatSidePanelState {
  if (state === null) {
    state = { ...DEFAULT_NATIVE_CHAT_SIDE_PANEL_STATE, ...readPersisted() }
  }
  return state
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setNativeChatSidePanelState(
  action: SetStateAction<NativeChatSidePanelState>
): void {
  const current = read()
  const next = typeof action === 'function' ? action(current) : action
  if (Object.is(next, current)) {
    return
  }
  state = next
  if (next.open !== current.open || next.width !== current.width) {
    writePersisted({ open: next.open, width: next.width })
  }
  for (const listener of listeners) {
    listener()
  }
}

/** One panel layout for the whole window: draft and session pages share it, and switching sessions keeps it. */
export function useNativeChatSidePanelState(): [
  NativeChatSidePanelState,
  (action: SetStateAction<NativeChatSidePanelState>) => void
] {
  return [useSyncExternalStore(subscribe, read, read), setNativeChatSidePanelState]
}

export function useNativeChatSidePanelOpen(): [boolean, (open: boolean) => void] {
  const [current, setState] = useNativeChatSidePanelState()
  return [current.open, (open) => setState((prev) => ({ ...prev, open }))]
}
