// The chat column keeps this much of its row, so column zones give way before the composer does.
const CHAT_RESERVED_WIDTH_PX = 360
const CHAT_RESERVED_ROW_SHARE = 0.5
const COLUMN_ZONE_MIN_WIDTH_PX = 200

export const CHAT_RESERVED_MIN_WIDTH = `min(${CHAT_RESERVED_WIDTH_PX}px, ${CHAT_RESERVED_ROW_SHARE * 100}%)`

/** A left, side or right zone's floor: narrower than usual when that many cannot fit beside the chat. */
export function columnZoneMinWidth(zoneCount: number): string {
  return `min(${COLUMN_ZONE_MIN_WIDTH_PX}px, calc((100% - ${CHAT_RESERVED_MIN_WIDTH}) / ${Math.max(1, zoneCount)}))`
}

/** The widest a column zone may be dragged: its row less the reserved chat and the other zones. */
export function maxColumnZoneWidthPx(rowWidth: number, otherZonesWidth: number): number {
  const reserved = Math.min(CHAT_RESERVED_WIDTH_PX, rowWidth * CHAT_RESERVED_ROW_SHARE)
  return Math.max(0, rowWidth - reserved - otherZonesWidth)
}
