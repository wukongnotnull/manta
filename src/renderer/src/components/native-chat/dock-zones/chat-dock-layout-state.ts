import {
  DOCK_ZONE_IDS,
  type ChatDockLayout,
  type ChatDockTab,
  type DockZoneId,
  type DockZoneState,
  type NativeChatSidePanelKind
} from '../../../../../shared/native-chat/chat-dock-layout'

export { DOCK_ZONE_IDS }
export type { ChatDockLayout, ChatDockTab, DockZoneId, DockZoneState, NativeChatSidePanelKind }

export const EMPTY_CHAT_DOCK_LAYOUT: ChatDockLayout = {
  zones: {},
  sizes: {},
  expandedZone: null,
  visible: false,
  launcherSummoned: false
}

export function createDockZoneState(
  tabs: readonly ChatDockTab[],
  activeTabId: string | null
): DockZoneState {
  return { tabs, activeTabId }
}

function clampRatio(ratio: number): number {
  return Math.min(1, Math.max(0, ratio))
}

function withoutTab(state: DockZoneState, tabId: string): DockZoneState {
  const tabs = state.tabs.filter((tab) => tab.id !== tabId)
  return createDockZoneState(
    tabs,
    state.activeTabId === tabId ? (tabs.at(-1)?.id ?? null) : state.activeTabId
  )
}

function pruneEmptyZones(zones: ChatDockLayout['zones']): ChatDockLayout['zones'] {
  const next: ChatDockLayout['zones'] = {}
  for (const zone of DOCK_ZONE_IDS) {
    const state = zones[zone]
    if (state && state.tabs.length > 0) {
      next[zone] = state
    }
  }
  return next
}

function pruneExpandedZone(layout: ChatDockLayout): ChatDockLayout {
  return layout.expandedZone !== null && !layout.zones[layout.expandedZone]
    ? { ...layout, expandedZone: null }
    : layout
}

function findTabZone(layout: ChatDockLayout, tabId: string): DockZoneId | undefined {
  return DOCK_ZONE_IDS.find((zone) => layout.zones[zone]?.tabs.some((tab) => tab.id === tabId))
}

function findKindZone(
  layout: ChatDockLayout,
  kind: NativeChatSidePanelKind
): DockZoneId | undefined {
  return DOCK_ZONE_IDS.find((zone) => layout.zones[zone]?.tabs.some((tab) => tab.kind === kind))
}

function putTab(layout: ChatDockLayout, zone: DockZoneId, tab: ChatDockTab): ChatDockLayout {
  const zones: ChatDockLayout['zones'] = {}
  for (const z of DOCK_ZONE_IDS) {
    const state = layout.zones[z]
    if (state && z !== zone) {
      zones[z] = withoutTab(state, tab.id)
    }
  }
  const target = layout.zones[zone]
  const kept = target ? withoutTab(target, tab.id).tabs : []
  zones[zone] = createDockZoneState([...kept, tab], tab.id)
  return pruneExpandedZone({ ...layout, zones: pruneEmptyZones(zones) })
}

/**
 * Opens `kind` in `zone` (default: side), moving it there when it is already open elsewhere.
 * One tab per kind per chat; the id defaults to the kind unless a backing record supplies one.
 */
export function openDockKind(
  layout: ChatDockLayout,
  kind: NativeChatSidePanelKind,
  zone?: DockZoneId,
  id?: string
): ChatDockLayout {
  const existingZone = findKindZone(layout, kind)
  if (existingZone !== undefined && zone === undefined) {
    const existing = layout.zones[existingZone]
    const tab = existing?.tabs.find((candidate) => candidate.kind === kind)
    if (existing && tab && (existing.activeTabId !== tab.id || !layout.visible)) {
      return {
        ...layout,
        visible: true,
        launcherSummoned: false,
        zones: { ...layout.zones, [existingZone]: createDockZoneState(existing.tabs, tab.id) }
      }
    }
    return layout
  }
  if (existingZone !== undefined && existingZone === zone) {
    const existing = layout.zones[existingZone]
    const tab = existing?.tabs.find((candidate) => candidate.kind === kind)
    if (existing && tab) {
      return {
        ...layout,
        visible: true,
        launcherSummoned: false,
        zones: { ...layout.zones, [existingZone]: createDockZoneState(existing.tabs, tab.id) }
      }
    }
    return layout
  }
  if (existingZone !== undefined && zone !== undefined) {
    const existing = layout.zones[existingZone]
    const tab = existing?.tabs.find((candidate) => candidate.kind === kind)
    if (tab) {
      return { ...putTab(layout, zone, tab), visible: true, launcherSummoned: false }
    }
  }
  return {
    ...putTab(layout, zone ?? 'side', { id: id ?? kind, kind }),
    visible: true,
    launcherSummoned: false
  }
}

export function openDockExtensionTab(
  layout: ChatDockLayout,
  id: string,
  zone?: DockZoneId
): ChatDockLayout {
  const existing = findTabZone(layout, id)
  const target = zone ?? existing ?? 'side'
  const next =
    existing === target
      ? setDockZoneActive(layout, target, id)
      : putTab(layout, target, { kind: 'extension', id })
  const expandedZone = next.expandedZone === target ? target : null
  if (next.visible && !next.launcherSummoned && expandedZone === next.expandedZone) {
    return next
  }
  return { ...next, visible: true, launcherSummoned: false, expandedZone }
}

/** Opens a group of singleton kinds in `zone` (default: side) and focuses `activeKind`. */
export function openDockKinds(
  layout: ChatDockLayout,
  kinds: readonly NativeChatSidePanelKind[],
  activeKind: NativeChatSidePanelKind,
  zone?: DockZoneId
): ChatDockLayout {
  let next = layout
  for (const kind of kinds) {
    next = openDockKind(next, kind, zone)
  }
  return openDockKind(next, activeKind, zone)
}

/** The side zone's only tab is not offered the right dock, which would render beside it identically. */
export function canMoveDockTabToZone(
  layout: ChatDockLayout,
  tabId: string,
  zone: DockZoneId
): boolean {
  const source = findTabZone(layout, tabId)
  if (source === undefined || source === zone) {
    return source === zone
  }
  if (source === 'side' && zone === 'right' && (layout.zones.side?.tabs.length ?? 0) < 2) {
    return false
  }
  return true
}

export function moveDockTab(
  layout: ChatDockLayout,
  tabId: string,
  zone: DockZoneId
): ChatDockLayout {
  const source = findTabZone(layout, tabId)
  if (source === undefined || !canMoveDockTabToZone(layout, tabId, zone)) {
    return layout
  }
  if (source === zone) {
    const state = layout.zones[zone]
    if (!state || state.activeTabId === tabId) {
      return layout
    }
    return { ...layout, zones: { ...layout.zones, [zone]: createDockZoneState(state.tabs, tabId) } }
  }
  const tab = layout.zones[source]?.tabs.find((candidate) => candidate.id === tabId)
  if (!tab) {
    return layout
  }
  return putTab(layout, zone, tab)
}

export function closeDockTab(layout: ChatDockLayout, tabId: string): ChatDockLayout {
  const source = findTabZone(layout, tabId)
  if (source === undefined) {
    return layout
  }
  const state = layout.zones[source]
  if (!state) {
    return layout
  }
  const zones = pruneEmptyZones({ ...layout.zones, [source]: withoutTab(state, tabId) })
  const emptied = !DOCK_ZONE_IDS.some((zone) => zones[zone])
  return pruneExpandedZone({
    ...layout,
    zones,
    launcherSummoned: emptied ? false : layout.launcherSummoned
  })
}

export function closeOtherDockTabs(layout: ChatDockLayout, tabId: string): ChatDockLayout {
  const source = findTabZone(layout, tabId)
  const state = source === undefined ? undefined : layout.zones[source]
  const tab = state?.tabs.find((candidate) => candidate.id === tabId)
  if (source === undefined || !state || !tab) {
    return layout
  }
  return {
    ...layout,
    zones: { ...layout.zones, [source]: createDockZoneState([tab], tab.id) }
  }
}

export function closeAllDockTabs(layout: ChatDockLayout, zone: DockZoneId): ChatDockLayout {
  if (!layout.zones[zone]) {
    return layout
  }
  const zones = { ...layout.zones }
  delete zones[zone]
  const emptied = !DOCK_ZONE_IDS.some((z) => zones[z])
  return pruneExpandedZone({
    ...layout,
    zones,
    launcherSummoned: emptied ? false : layout.launcherSummoned
  })
}

export function reorderDockTab(
  layout: ChatDockLayout,
  zone: DockZoneId,
  tabId: string,
  delta: -1 | 1
): ChatDockLayout {
  const state = layout.zones[zone]
  if (!state) {
    return layout
  }
  const index = state.tabs.findIndex((tab) => tab.id === tabId)
  const target = index + delta
  if (index === -1 || target < 0 || target >= state.tabs.length) {
    return layout
  }
  const tabs = [...state.tabs]
  ;[tabs[index], tabs[target]] = [tabs[target], tabs[index]]
  return { ...layout, zones: { ...layout.zones, [zone]: { ...state, tabs } } }
}

export function setDockZoneActive(
  layout: ChatDockLayout,
  zone: DockZoneId,
  tabId: string
): ChatDockLayout {
  const state = layout.zones[zone]
  if (!state || state.activeTabId === tabId || !state.tabs.some((tab) => tab.id === tabId)) {
    return layout
  }
  return { ...layout, zones: { ...layout.zones, [zone]: createDockZoneState(state.tabs, tabId) } }
}

export function setDockZoneSize(
  layout: ChatDockLayout,
  zone: DockZoneId,
  ratio: number | null
): ChatDockLayout {
  const sizes = { ...layout.sizes }
  if (ratio === null) {
    if (sizes[zone] === undefined) {
      return layout
    }
    delete sizes[zone]
  } else {
    sizes[zone] = clampRatio(ratio)
  }
  return { ...layout, sizes }
}

export function setDockExpandedZone(
  layout: ChatDockLayout,
  zone: DockZoneId | null
): ChatDockLayout {
  return layout.expandedZone === zone ? layout : { ...layout, expandedZone: zone }
}

export function setDockVisible(layout: ChatDockLayout, visible: boolean): ChatDockLayout {
  if (!visible) {
    return layout.visible === visible && !layout.launcherSummoned
      ? layout
      : { ...layout, visible, launcherSummoned: false }
  }
  // Re-asserting visibility on an empty dock is a fresh summon, even when already visible:
  // the passively emptied dock answers the user's explicit call again.
  const launcherSummoned = dockTabCount(layout) === 0
  if (layout.visible && layout.launcherSummoned === launcherSummoned) {
    return layout
  }
  return { ...layout, visible, launcherSummoned }
}

export function dockTabCount(layout: ChatDockLayout): number {
  return DOCK_ZONE_IDS.reduce((count, zone) => count + (layout.zones[zone]?.tabs.length ?? 0), 0)
}

/** The launcher answers an explicit summon only; passive emptying never recalls it. */
export function shouldShowDockLauncher(layout: ChatDockLayout): boolean {
  return layout.visible && layout.launcherSummoned && dockTabCount(layout) === 0
}

/** Whether any dock zone or the summoned empty launcher is currently shown on screen. */
export function isDockOnScreen(layout: ChatDockLayout | undefined): boolean {
  if (!layout || !layout.visible) {
    return false
  }
  return dockTabCount(layout) > 0 || layout.launcherSummoned
}
