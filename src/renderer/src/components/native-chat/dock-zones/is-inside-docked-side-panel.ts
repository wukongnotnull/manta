const DOCKED_SIDE_PANEL_SELECTOR = '[data-native-chat-side-panel], [data-chat-dock-zone]'
const SIDE_PANEL_TERMINAL_SELECTOR = '[data-native-chat-side-panel-terminal]'

function toElement(target: EventTarget | null): Element | null {
  return target instanceof Element ? target : target instanceof Node ? target.parentElement : null
}

/** True when `target` is inside a docked side panel nested beneath `ownerRoot` (not an ancestor dock zone hosting `ownerRoot`, e.g. embedded side chat). */
export function isTargetInNestedDockedSidePanel(
  target: EventTarget | null,
  ownerRoot: Element | null
): boolean {
  if (!ownerRoot) {
    return false
  }
  const dockZone = toElement(target)?.closest(DOCKED_SIDE_PANEL_SELECTOR)
  return Boolean(dockZone && ownerRoot.contains(dockZone))
}

export function isSidePanelTerminalTarget(target: EventTarget | null): boolean {
  return toElement(target)?.closest(SIDE_PANEL_TERMINAL_SELECTOR) != null
}
