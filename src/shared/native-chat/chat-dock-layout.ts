export const BOT_CHAT_SIDE_PANEL_KINDS = [
  'bot-home',
  'bot-connectors',
  'bot-chats',
  'bot-people'
] as const

export type BotChatSidePanelKind = (typeof BOT_CHAT_SIDE_PANEL_KINDS)[number]

export const NATIVE_CHAT_SIDE_PANEL_KINDS = [
  ...BOT_CHAT_SIDE_PANEL_KINDS,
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

export const DOCK_ZONE_IDS = ['left', 'right', 'top', 'bottom', 'side'] as const
export type DockZoneId = (typeof DOCK_ZONE_IDS)[number]

export type ChatDockTab = {
  /** Backing record id for terminal/browser; the kind itself for derived kinds. */
  id: string
  kind: NativeChatSidePanelKind | 'extension'
}

export type DockZoneState = {
  tabs: readonly ChatDockTab[]
  activeTabId: string | null
}

export type ChatDockLayout = {
  /** Empty zones are absent: an emptied zone collapses instead of rendering. */
  zones: Partial<Record<DockZoneId, DockZoneState>>
  /** Container ratios the user dragged; absent entries fall back to default shares. */
  sizes: Partial<Record<DockZoneId, number>>
  expandedZone: DockZoneId | null
  /** Master visibility for every zone; hidden zones keep their state. */
  visible: boolean
  /** Set only by an explicit summon of an empty dock; passive emptying clears it. */
  launcherSummoned: boolean
}

export type PersistedChatDockLayout = ChatDockLayout & {
  version: 1
  extensionTabs?: { zone: DockZoneId; index: number; id: string; active: boolean }[]
}
