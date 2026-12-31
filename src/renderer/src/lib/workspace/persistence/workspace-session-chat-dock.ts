import {
  DOCK_ZONE_IDS,
  type ChatDockLayout,
  type ChatDockTab,
  type PersistedChatDockLayout
} from '../../../../../shared/native-chat/chat-dock-layout'
import { isPluginPanelTabKey } from '../../../../../shared/plugins/frames/plugin-tab-key'
import { createDockZoneState } from '../../../components/native-chat/dock-zones/chat-dock-layout-state'

// Old readers discard a whole layout if even one tab kind is unknown.
export function persistChatDockLayout(layout: ChatDockLayout): PersistedChatDockLayout {
  const zones = { ...layout.zones }
  const extensionTabs: NonNullable<PersistedChatDockLayout['extensionTabs']> = []
  for (const zone of DOCK_ZONE_IDS) {
    const state = zones[zone]
    if (!state) {
      continue
    }
    const tabs = state.tabs.filter((tab, index) => {
      if (tab.kind !== 'extension') {
        return true
      }
      extensionTabs.push({ zone, index, id: tab.id, active: state.activeTabId === tab.id })
      return false
    })
    if (!tabs.length) {
      delete zones[zone]
    } else if (tabs.length !== state.tabs.length) {
      zones[zone] = createDockZoneState(
        tabs,
        tabs.some((t) => t.id === state.activeTabId) ? state.activeTabId : tabs[0].id
      )
    }
  }
  return { ...layout, zones, version: 1, ...(extensionTabs.length ? { extensionTabs } : {}) }
}

export function restoreChatDockLayout({
  version: _version,
  extensionTabs,
  ...layout
}: PersistedChatDockLayout): ChatDockLayout {
  if (!extensionTabs?.length) {
    return layout
  }
  const zones = { ...layout.zones }
  const seen = new Set(DOCK_ZONE_IDS.flatMap((zone) => zones[zone]?.tabs.map((t) => t.id) ?? []))
  for (const { zone, index, id, active } of extensionTabs) {
    if (!isPluginPanelTabKey(id) || seen.has(id)) {
      continue
    }
    seen.add(id)
    const state = zones[zone]
    const tabs: ChatDockTab[] = [...(state?.tabs ?? [])]
    tabs.splice(index, 0, { kind: 'extension', id })
    zones[zone] = createDockZoneState(tabs, active ? id : (state?.activeTabId ?? id))
  }
  return {
    ...layout,
    zones,
    expandedZone: layout.expandedZone && zones[layout.expandedZone] ? layout.expandedZone : null
  }
}

export function buildPersistedChatDockLayouts(
  layouts: Record<string, ChatDockLayout>
): Record<string, PersistedChatDockLayout> | undefined {
  const entries = Object.entries(layouts).filter(([sessionKey]) => sessionKey !== 'new-session')
  return entries.length
    ? Object.fromEntries(entries.map(([key, layout]) => [key, persistChatDockLayout(layout)]))
    : undefined
}

export function runtimeChatDockLayouts(
  layouts: Record<string, PersistedChatDockLayout> | undefined
): Record<string, ChatDockLayout> {
  return Object.fromEntries(
    Object.entries(layouts ?? {}).map(([key, layout]) => [key, restoreChatDockLayout(layout)])
  )
}
