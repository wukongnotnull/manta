import { describe, expect, it } from 'vitest'
import {
  canMoveDockTabToZone,
  closeDockTab,
  dockTabCount,
  isDockOnScreen,
  moveDockTab,
  openDockKind,
  reorderDockTab,
  setDockExpandedZone,
  setDockVisible,
  setDockZoneActive,
  setDockZoneSize,
  shouldShowDockLauncher,
  EMPTY_CHAT_DOCK_LAYOUT,
  type ChatDockLayout
} from './chat-dock-layout-state'

function openTerminalInSide(): ChatDockLayout {
  return openDockKind(EMPTY_CHAT_DOCK_LAYOUT, 'terminal')
}

describe('chat dock layout state machine', () => {
  it('opens a kind into the side zone by default and activates it', () => {
    const layout = openTerminalInSide()
    expect(layout.zones.side?.tabs).toEqual([{ id: 'terminal', kind: 'terminal' }])
    expect(layout.zones.side?.activeTabId).toBe('terminal')
    expect(dockTabCount(layout)).toBe(1)
  })

  it('opening a kind implies the dock is visible', () => {
    expect(openTerminalInSide().visible).toBe(true)
    const hidden = setDockVisible(openTerminalInSide(), false)
    expect(openDockKind(hidden, 'terminal').visible).toBe(true)
    expect(openDockKind(hidden, 'browser').visible).toBe(true)
  })

  it('opening the same kind twice never duplicates it', () => {
    const once = openTerminalInSide()
    const twice = openDockKind(once, 'terminal')
    expect(dockTabCount(twice)).toBe(1)
    expect(twice).toBe(once)
  })

  it('opening a kind into an explicit zone places it there', () => {
    const layout = openDockKind(EMPTY_CHAT_DOCK_LAYOUT, 'browser', 'bottom')
    expect(layout.zones.bottom?.tabs).toEqual([{ id: 'browser', kind: 'browser' }])
    expect(layout.zones.side).toBeUndefined()
  })

  it('opening an existing kind into another zone moves it there', () => {
    const layout = openDockKind(openTerminalInSide(), 'terminal', 'bottom')
    expect(layout.zones.side).toBeUndefined()
    expect(layout.zones.bottom?.tabs).toEqual([{ id: 'terminal', kind: 'terminal' }])
    expect(layout.zones.bottom?.activeTabId).toBe('terminal')
  })

  it('moveDockTab removes the tab from every other zone and activates it in the target', () => {
    const withTwo = openDockKind(openTerminalInSide(), 'browser')
    const moved = moveDockTab(withTwo, 'browser', 'right')
    expect(moved.zones.side?.tabs).toEqual([{ id: 'terminal', kind: 'terminal' }])
    expect(moved.zones.right?.tabs).toEqual([{ id: 'browser', kind: 'browser' }])
    expect(moved.zones.right?.activeTabId).toBe('browser')
  })

  it('collapses the source zone when its last tab moves out', () => {
    const moved = moveDockTab(openTerminalInSide(), 'terminal', 'bottom')
    expect(moved.zones.side).toBeUndefined()
    expect(dockTabCount(moved)).toBe(1)
  })

  it('moving within the same zone only reactivates the tab', () => {
    const withTwo = openDockKind(openTerminalInSide(), 'browser')
    const moved = moveDockTab(withTwo, 'terminal', 'side')
    expect(moved.zones.side?.tabs).toHaveLength(2)
    expect(moved.zones.side?.activeTabId).toBe('terminal')
  })

  it('forbids moving the side zone-only tab to the right zone', () => {
    const single = openTerminalInSide()
    expect(canMoveDockTabToZone(single, 'terminal', 'right')).toBe(false)
    expect(moveDockTab(single, 'terminal', 'right')).toBe(single)
  })

  it('allows moving one of several side tabs to the right zone', () => {
    const withTwo = openDockKind(openTerminalInSide(), 'browser')
    expect(canMoveDockTabToZone(withTwo, 'browser', 'right')).toBe(true)
    expect(moveDockTab(withTwo, 'browser', 'right').zones.right?.tabs).toHaveLength(1)
  })

  it('closeDockTab falls back to the last remaining tab and collapses empty zones', () => {
    const withTwo = openDockKind(openTerminalInSide(), 'browser')
    const closedActive = closeDockTab(withTwo, 'browser')
    expect(closedActive.zones.side?.activeTabId).toBe('terminal')
    const closedLast = closeDockTab(closedActive, 'terminal')
    expect(closedLast.zones.side).toBeUndefined()
    expect(dockTabCount(closedLast)).toBe(0)
  })

  it('reorderDockTab swaps neighbors and ignores out-of-range moves', () => {
    const layout = openDockKind(openDockKind(openTerminalInSide(), 'browser'), 'files')
    const reordered = reorderDockTab(layout, 'side', 'browser', -1)
    expect(reordered.zones.side?.tabs.map((tab) => tab.kind)).toEqual([
      'browser',
      'terminal',
      'files'
    ])
    expect(reorderDockTab(layout, 'side', 'terminal', -1)).toBe(layout)
    expect(reorderDockTab(layout, 'side', 'files', 1)).toBe(layout)
  })

  it('setDockZoneActive rejects tabs foreign to the zone', () => {
    const layout = openTerminalInSide()
    expect(setDockZoneActive(layout, 'side', 'browser')).toBe(layout)
    expect(setDockZoneActive(layout, 'side', 'terminal').zones.side?.activeTabId).toBe('terminal')
  })

  it('hiding preserves the whole layout and showing restores it', () => {
    const layout = setDockVisible(
      moveDockTab(openDockKind(openTerminalInSide(), 'browser'), 'browser', 'bottom'),
      true
    )
    const hidden = setDockVisible(layout, false)
    expect(hidden.visible).toBe(false)
    expect(hidden.zones).toEqual(layout.zones)
    const shown = setDockVisible(hidden, true)
    expect(shown).toEqual(layout)
  })

  it('shows the launcher only for an explicit summon with no tabs anywhere', () => {
    expect(shouldShowDockLauncher(EMPTY_CHAT_DOCK_LAYOUT)).toBe(false)
    const visibleEmpty = setDockVisible(EMPTY_CHAT_DOCK_LAYOUT, true)
    expect(shouldShowDockLauncher(visibleEmpty)).toBe(true)
    const withTab = openTerminalInSide()
    expect(shouldShowDockLauncher(setDockVisible(withTab, true))).toBe(false)
  })

  it('passive emptying dismisses the launcher until the next explicit summon', () => {
    const summoned = setDockVisible(EMPTY_CHAT_DOCK_LAYOUT, true)
    expect(shouldShowDockLauncher(summoned)).toBe(true)
    expect(isDockOnScreen(summoned)).toBe(true)
    const withTab = openDockKind(summoned, 'terminal')
    expect(withTab.launcherSummoned).toBe(false)
    expect(isDockOnScreen(withTab)).toBe(true)
    expect(isDockOnScreen(setDockVisible(withTab, false))).toBe(false)
    const emptied = closeDockTab(withTab, 'terminal')
    expect(dockTabCount(emptied)).toBe(0)
    expect(emptied.visible).toBe(true)
    expect(shouldShowDockLauncher(emptied)).toBe(false)
    expect(isDockOnScreen(emptied)).toBe(false)
    const resummoned = setDockVisible(setDockVisible(emptied, false), true)
    expect(shouldShowDockLauncher(resummoned)).toBe(true)
    expect(isDockOnScreen(resummoned)).toBe(true)
    // Re-asserting visibility without hiding first also answers as a fresh summon.
    expect(shouldShowDockLauncher(setDockVisible(emptied, true))).toBe(true)
  })

  it('tracks sizes and expanded zone per zone', () => {
    const layout = openTerminalInSide()
    const sized = setDockZoneSize(layout, 'side', 0.42)
    expect(sized.sizes.side).toBe(0.42)
    const reset = setDockZoneSize(sized, 'side', null)
    expect(reset.sizes.side).toBeUndefined()
    const expanded = setDockExpandedZone(layout, 'side')
    expect(expanded.expandedZone).toBe('side')
    expect(setDockExpandedZone(expanded, null).expandedZone).toBeNull()
  })

  it('clamps size ratios into the unit interval', () => {
    const layout = openTerminalInSide()
    expect(setDockZoneSize(layout, 'side', 1.4).sizes.side).toBe(1)
    expect(setDockZoneSize(layout, 'side', -0.5).sizes.side).toBe(0)
  })
})
