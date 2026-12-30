import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { ResizeHandlePill } from '@/components/pane-resize/ResizeHandlePill'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

const STORAGE_KEY = 'manta.nativeChat.sidePanel.fileTreeWidth.v1'
const DEFAULT_WIDTH = 220
const MIN_WIDTH = 160
const MAX_WIDTH = 600
const MIN_CONTENT_WIDTH = 220
const DRAG_DEADZONE_PX = 4
const KEY_STEP_PX = 16

function maxWidthIn(containerWidth: number): number {
  // Hidden panes measure zero, which says nothing about the room available.
  if (containerWidth <= 0) {
    return MAX_WIDTH
  }
  return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, containerWidth - MIN_CONTENT_WIDTH))
}

function clampWidth(width: number, maxWidth = MAX_WIDTH): number {
  return Math.round(Math.min(maxWidth, Math.max(MIN_WIDTH, width)))
}

const listeners = new Set<() => void>()
let storedWidth: number | null = null

function readStoredWidth(): number {
  if (storedWidth === null) {
    let saved = Number.NaN
    try {
      saved = Number.parseFloat(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '')
    } catch {
      // Storage can be unavailable; fall back to the default width.
    }
    storedWidth = Number.isFinite(saved) ? clampWidth(saved) : DEFAULT_WIDTH
  }
  return storedWidth
}

function storeWidth(width: number): void {
  storedWidth = width
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, String(width))
  } catch {
    // Storage can be full or unavailable; the width still holds for this session.
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function resetWidth(): void {
  storeWidth(DEFAULT_WIDTH)
}

/** The file tree's column, resizable from the edge it shares with the open file. */
export function SidePanelFileTreeFrame({
  fill,
  position,
  children
}: {
  fill?: boolean
  position: 'left' | 'right'
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const preferredWidth = useSyncExternalStore(subscribe, readStoredWidth, () => DEFAULT_WIDTH)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const endDrag = useRef<(() => void) | null>(null)
  const [maxWidth, setMaxWidth] = useState(MAX_WIDTH)
  const [draftWidth, setDraftWidth] = useState<number | null>(null)
  // Only the rendered width shrinks with the panel, so widening it restores the saved choice.
  const width = clampWidth(draftWidth ?? preferredWidth, maxWidth)
  const growSign = position === 'left' ? 1 : -1

  useLayoutEffect(() => {
    const container = frameRef.current?.parentElement
    if (fill || !container) {
      return
    }
    const measure = (): void => setMaxWidth(maxWidthIn(container.clientWidth))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => {
      observer.disconnect()
      endDrag.current?.()
    }
  }, [fill])

  const commit = (next: number): void => {
    if (next !== width) {
      storeWidth(next)
    }
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || endDrag.current) {
      return
    }
    event.preventDefault()
    const handle = event.currentTarget
    const { pointerId, clientX: startX } = event
    let next: number | null = null
    handle.setPointerCapture(pointerId)
    const releaseWebviews = acquireWebviewsDragPassthrough()
    const handleMove = (move: PointerEvent): void => {
      if (move.pointerId !== pointerId) {
        return
      }
      // A release outside the window can arrive as a buttonless move.
      if (move.buttons === 0) {
        end()
        return
      }
      const delta = move.clientX - startX
      if (next === null && Math.abs(delta) <= DRAG_DEADZONE_PX) {
        return
      }
      next = clampWidth(width + delta * growSign, maxWidth)
      setDraftWidth(next)
    }
    const end = (): void => {
      endDrag.current = null
      handle.removeEventListener('pointermove', handleMove)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('lostpointercapture', end)
      window.removeEventListener('blur', end)
      releaseWebviews()
      setDraftWidth(null)
      if (next !== null) {
        commit(next)
      }
    }
    endDrag.current = end
    handle.addEventListener('pointermove', handleMove)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('lostpointercapture', end)
    window.addEventListener('blur', end)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      resetWidth()
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const direction = event.key === 'ArrowRight' ? 1 : -1
      commit(clampWidth(width + direction * growSign * KEY_STEP_PX, maxWidth))
    }
  }

  return (
    <div
      ref={frameRef}
      data-side-panel-file-tree-position={fill ? 'fill' : position}
      className={cn(
        'relative flex flex-col gap-1.5 border-chat-composer-border p-2',
        fill ? 'min-w-0 flex-1' : position === 'left' ? 'shrink-0 border-r' : 'shrink-0 border-l'
      )}
      style={fill ? undefined : { width }}
    >
      {children}
      {fill ? null : (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={t(
            'auto.components.editor.CombinedDiffFileTree.resizeFileTree',
            'Resize file tree'
          )}
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={maxWidth}
          aria-valuenow={width}
          className={cn(
            'group absolute inset-y-0 z-10 w-2 cursor-col-resize touch-none focus-visible:outline-none',
            position === 'left' ? '-right-1' : '-left-1'
          )}
          onPointerDown={handlePointerDown}
          onDoubleClick={resetWidth}
          onKeyDown={handleKeyDown}
        >
          <ResizeHandlePill orientation="vertical" active={draftWidth !== null} />
        </div>
      )}
    </div>
  )
}
