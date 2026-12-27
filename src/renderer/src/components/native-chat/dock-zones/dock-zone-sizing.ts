import type { DockZoneId } from './chat-dock-layout-state'

// The chat keeps this much of its row and of its surface, so zones give way before the composer does.
const CHAT_RESERVED_WIDTH_PX = 360
// Tall enough for the chat header and a composer whose context row has wrapped onto two lines.
const CHAT_RESERVED_HEIGHT_PX = 360
const CHAT_RESERVED_SHARE = 0.5
const COLUMN_ZONE_FLOOR_PX = 200
const BAND_ZONE_FLOOR_PX = 120
const COLUMN_ZONE_MIN_RESIZE_PX = 280
const BAND_ZONE_MIN_RESIZE_PX = 160

export const CHAT_RESERVED_MIN_WIDTH = `min(${CHAT_RESERVED_WIDTH_PX}px, ${CHAT_RESERVED_SHARE * 100}%)`
export const CHAT_RESERVED_MIN_HEIGHT = `min(${CHAT_RESERVED_HEIGHT_PX}px, ${CHAT_RESERVED_SHARE * 100}%)`

/** Top and bottom span the surface; left, side and right are columns beside the chat. */
export function isBandZone(zone: DockZoneId): boolean {
  return zone === 'top' || zone === 'bottom'
}

/** A zone's share of its container until the user resizes it. */
export function dockZoneDefaultBasis(zone: DockZoneId): string {
  return zone === 'side' ? '66%' : isBandZone(zone) ? '45%' : '34%'
}

export function dockZoneBasis(zone: DockZoneId, size: number | null | undefined): string {
  return size != null ? `${Math.round(size * 1000) / 10}%` : dockZoneDefaultBasis(zone)
}

/** A zone's floor: lower than usual when that many zones cannot fit beside the reserved chat. */
export function dockZoneMinSize(zone: DockZoneId, zoneCount: number): string {
  const [floor, reserved] = isBandZone(zone)
    ? [BAND_ZONE_FLOOR_PX, CHAT_RESERVED_MIN_HEIGHT]
    : [COLUMN_ZONE_FLOOR_PX, CHAT_RESERVED_MIN_WIDTH]
  return `min(${floor}px, calc((100% - ${reserved}) / ${Math.max(1, zoneCount)}))`
}

/** A resize stays between its minimum and what the reserved chat and the other zones leave. */
export function clampDockZoneResizePx(
  zone: DockZoneId,
  px: number,
  containerSize: number,
  otherZonesSize: number
): number {
  const [min, reservedPx] = isBandZone(zone)
    ? [BAND_ZONE_MIN_RESIZE_PX, CHAT_RESERVED_HEIGHT_PX]
    : [COLUMN_ZONE_MIN_RESIZE_PX, CHAT_RESERVED_WIDTH_PX]
  const reserved = Math.min(reservedPx, containerSize * CHAT_RESERVED_SHARE)
  return Math.min(Math.max(px, min), Math.max(0, containerSize - reserved - otherZonesSize))
}
