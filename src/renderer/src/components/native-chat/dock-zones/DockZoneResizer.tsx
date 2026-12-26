import { useCallback } from 'react'
import type { DockZoneId } from './chat-dock-layout-state'
import { clampDockZoneResizePx, isBandZone } from './dock-zone-sizing'

const DRAG_THRESHOLD_PX = 4
const KEYBOARD_RESIZE_STEP_PX = 16

/** Pointer delta in px toward growing the zone, by which edge its resizer sits on. */
function zoneDelta(zone: DockZoneId, rect: DOMRect, clientX: number, clientY: number): number {
  switch (zone) {
    case 'left':
      return clientX - rect.left
    case 'right':
    case 'side':
      return rect.right - clientX
    case 'top':
      return clientY - rect.top
    case 'bottom':
      return rect.bottom - clientY
  }
}

/** What the other zones on this zone's axis take of the container it is measured against. */
function otherZonesSize(
  container: HTMLElement | null,
  own: HTMLElement | null,
  band: boolean
): number {
  let size = 0
  for (const zone of container?.querySelectorAll<HTMLElement>('[data-chat-dock-zone]') ?? []) {
    const zoneIsBand = zone.dataset.chatDockZone === 'top' || zone.dataset.chatDockZone === 'bottom'
    if (zone !== own && zoneIsBand === band) {
      const rect = zone.getBoundingClientRect()
      size += band ? rect.height : rect.width
    }
  }
  return size
}

export function DockZoneResizer({
  zone,
  zoneRef,
  containerRef,
  setSize,
  label
}: {
  zone: DockZoneId
  zoneRef: React.RefObject<HTMLElement | null>
  /** The row (vertical zones) or surface (horizontal zones) the ratio is measured against. */
  containerRef: React.RefObject<HTMLElement | null>
  setSize: (ratio: number | null) => void
  label: string
}): React.JSX.Element {
  const horizontal = zone === 'left' || zone === 'right' || zone === 'side'
  const write = useCallback(
    (px: number) => {
      const container = containerRef.current?.getBoundingClientRect()
      const span = horizontal ? container?.width : container?.height
      if (!span || span <= 0) {
        return
      }
      const others = otherZonesSize(containerRef.current, zoneRef.current, isBandZone(zone))
      setSize(clampDockZoneResizePx(zone, px, span, others) / span)
    },
    [containerRef, horizontal, setSize, zone, zoneRef]
  )
  const startResize = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) {
      return
    }
    const rect = zoneRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }
    event.preventDefault()
    const handle = event.currentTarget
    const startX = event.clientX
    const startY = event.clientY
    let dragging = false
    const previousCursor = document.body.style.cursor
    const previousSelect = document.body.style.userSelect
    const onMove = (move: PointerEvent): void => {
      const distance = horizontal
        ? Math.abs(move.clientX - startX)
        : Math.abs(move.clientY - startY)
      if (!dragging && distance <= DRAG_THRESHOLD_PX) {
        return
      }
      if (!dragging) {
        dragging = true
        handle.dataset.dragging = 'true'
        document.body.style.cursor = horizontal ? 'col-resize' : 'row-resize'
        document.body.style.userSelect = 'none'
      }
      write(zoneDelta(zone, rect, move.clientX, move.clientY))
    }
    const onUp = (): void => {
      delete handle.dataset.dragging
      document.body.style.cursor = previousCursor
      document.body.style.userSelect = previousSelect
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-label={label}
      className={
        horizontal
          ? `group absolute top-0 bottom-0 z-[15] flex w-2 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none ${zone === 'left' ? '-right-1' : '-left-1'}`
          : `group absolute right-0 left-0 z-[15] flex h-2 cursor-row-resize touch-none items-center justify-center focus-visible:outline-none ${zone === 'top' ? '-bottom-1' : '-top-1'}`
      }
      onPointerDown={startResize}
      onDoubleClick={() => setSize(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          setSize(null)
          return
        }
        const growKey = horizontal
          ? zone === 'left'
            ? 'ArrowRight'
            : 'ArrowLeft'
          : zone === 'top'
            ? 'ArrowDown'
            : 'ArrowUp'
        const shrinkKey = horizontal
          ? zone === 'left'
            ? 'ArrowLeft'
            : 'ArrowRight'
          : zone === 'top'
            ? 'ArrowUp'
            : 'ArrowDown'
        if (event.key !== growKey && event.key !== shrinkKey) {
          return
        }
        event.preventDefault()
        const rect = zoneRef.current?.getBoundingClientRect()
        const current = horizontal ? (rect?.width ?? 0) : (rect?.height ?? 0)
        const delta = event.key === growKey ? KEYBOARD_RESIZE_STEP_PX : -KEYBOARD_RESIZE_STEP_PX
        write(current + delta)
      }}
    >
      <span
        className={`${
          horizontal ? 'h-9 w-0.5' : 'h-0.5 w-9'
        } rounded-full bg-transparent transition-colors group-hover:bg-chat-focus-ring group-focus-visible:bg-chat-focus-ring group-data-[dragging=true]:bg-chat-focus-ring`}
      />
    </div>
  )
}
