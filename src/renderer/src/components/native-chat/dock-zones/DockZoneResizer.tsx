import { useCallback } from 'react'
import type { DockZoneId } from './chat-dock-layout-state'
import { maxColumnZoneWidthPx } from './dock-zone-chat-reserve'

const DRAG_THRESHOLD_PX = 4
const KEYBOARD_RESIZE_STEP_PX = 16

const MIN_RATIO = 0.1
const MAX_RATIO = 0.8

function clampRatio(ratio: number): number {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio))
}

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

function otherZonesWidth(row: HTMLElement | null, own: HTMLElement | null): number {
  let width = 0
  for (const zone of row?.querySelectorAll<HTMLElement>('[data-chat-dock-zone]') ?? []) {
    if (zone !== own) {
      width += zone.getBoundingClientRect().width
    }
  }
  return width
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
      const maxPx = horizontal
        ? maxColumnZoneWidthPx(span, otherZonesWidth(containerRef.current, zoneRef.current))
        : span
      setSize(clampRatio(Math.min(px, maxPx) / span))
    },
    [containerRef, horizontal, setSize, zoneRef]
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
