import {
  EMPTY_CHAT_DOCK_LAYOUT,
  closeAllDockTabs,
  closeDockTab,
  closeOtherDockTabs,
  moveDockTab,
  openDockExtensionTab,
  openDockKind,
  openDockKinds,
  reorderDockTab,
  setDockExpandedZone,
  setDockVisible,
  setDockZoneActive,
  setDockZoneSize,
  type ChatDockLayout,
  type DockZoneId,
  type NativeChatSidePanelKind
} from '@/components/native-chat/dock-zones/chat-dock-layout-state'
import { replaceRecordEntries } from '@/store/record-transitions/keyed-record-transitions'
import type { AppState } from '../../types'
import type { UISliceGet, UISliceSet } from './ui-slice-contract'

export type ChatDockActions = {
  chatDockLayoutBySessionId: Record<string, ChatDockLayout>
  receiveChatDockLayout: (sessionKey: string, layout: ChatDockLayout) => void
  openChatDockExtension: (sessionKey: string, id: string, zone?: DockZoneId) => void
  openChatDockKind: (
    sessionKey: string,
    kind: NativeChatSidePanelKind,
    zone?: DockZoneId,
    id?: string
  ) => void
  openChatDockKinds: (
    sessionKey: string,
    kinds: readonly NativeChatSidePanelKind[],
    activeKind: NativeChatSidePanelKind,
    zone?: DockZoneId
  ) => void
  closeChatDockTab: (sessionKey: string, tabId: string) => void
  deleteChatDockLayout: (sessionKey: string) => void
  closeOtherChatDockTabs: (sessionKey: string, tabId: string) => void
  closeAllChatDockTabs: (sessionKey: string, zone: DockZoneId) => void
  moveChatDockTab: (sessionKey: string, tabId: string, zone: DockZoneId) => void
  reorderChatDockTab: (sessionKey: string, zone: DockZoneId, tabId: string, delta: -1 | 1) => void
  setChatDockZoneActive: (sessionKey: string, zone: DockZoneId, tabId: string) => void
  setChatDockZoneSize: (sessionKey: string, zone: DockZoneId, ratio: number | null) => void
  setChatDockExpandedZone: (sessionKey: string, zone: DockZoneId | null) => void
  setChatDockVisible: (sessionKey: string, visible: boolean) => void
}

function transitionDockLayout(
  sessionKey: string,
  transition: (layout: ChatDockLayout) => ChatDockLayout
): (s: AppState) => AppState | Partial<AppState> {
  return (s) => {
    if (!sessionKey) {
      return s
    }
    const previous = s.chatDockLayoutBySessionId[sessionKey] ?? EMPTY_CHAT_DOCK_LAYOUT
    const next = transition(previous)
    if (next === previous) {
      return s
    }
    return {
      chatDockLayoutBySessionId: replaceRecordEntries<ChatDockLayout>(s.chatDockLayoutBySessionId, [
        [sessionKey, next]
      ])
    }
  }
}

export function createUiDockActions(set: UISliceSet, _get: UISliceGet): ChatDockActions {
  return {
    chatDockLayoutBySessionId: {},

    receiveChatDockLayout: (sessionKey, layout) =>
      set(transitionDockLayout(sessionKey, () => layout)),
    openChatDockExtension: (sessionKey, id, zone) =>
      set(transitionDockLayout(sessionKey, (layout) => openDockExtensionTab(layout, id, zone))),

    openChatDockKind: (sessionKey, kind, zone, id) =>
      set(transitionDockLayout(sessionKey, (layout) => openDockKind(layout, kind, zone, id))),

    openChatDockKinds: (sessionKey, kinds, activeKind, zone) =>
      set(
        transitionDockLayout(sessionKey, (layout) => openDockKinds(layout, kinds, activeKind, zone))
      ),

    closeChatDockTab: (sessionKey, tabId) =>
      set(transitionDockLayout(sessionKey, (layout) => closeDockTab(layout, tabId))),

    deleteChatDockLayout: (sessionKey) =>
      set((s) => {
        if (!Object.hasOwn(s.chatDockLayoutBySessionId, sessionKey)) {
          return s
        }
        return {
          chatDockLayoutBySessionId: replaceRecordEntries<ChatDockLayout>(
            s.chatDockLayoutBySessionId,
            [[sessionKey, null]]
          )
        }
      }),

    closeOtherChatDockTabs: (sessionKey, tabId) =>
      set(transitionDockLayout(sessionKey, (layout) => closeOtherDockTabs(layout, tabId))),

    closeAllChatDockTabs: (sessionKey, zone) =>
      set(transitionDockLayout(sessionKey, (layout) => closeAllDockTabs(layout, zone))),

    moveChatDockTab: (sessionKey, tabId, zone) =>
      set(transitionDockLayout(sessionKey, (layout) => moveDockTab(layout, tabId, zone))),

    reorderChatDockTab: (sessionKey, zone, tabId, delta) =>
      set(transitionDockLayout(sessionKey, (layout) => reorderDockTab(layout, zone, tabId, delta))),

    setChatDockZoneActive: (sessionKey, zone, tabId) =>
      set(transitionDockLayout(sessionKey, (layout) => setDockZoneActive(layout, zone, tabId))),

    setChatDockZoneSize: (sessionKey, zone, ratio) =>
      set(transitionDockLayout(sessionKey, (layout) => setDockZoneSize(layout, zone, ratio))),

    setChatDockExpandedZone: (sessionKey, zone) =>
      set(transitionDockLayout(sessionKey, (layout) => setDockExpandedZone(layout, zone))),

    setChatDockVisible: (sessionKey, visible) =>
      set(transitionDockLayout(sessionKey, (layout) => setDockVisible(layout, visible)))
  }
}
