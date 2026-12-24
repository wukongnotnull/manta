import type { SetStateAction } from 'react'
import {
  clampNativeChatSidePanelWidth,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'

const DRAG_THRESHOLD_PX = 4
const KEYBOARD_RESIZE_STEP_PX = 16

export function NativeChatSidePanelResizer({
  panelRef,
  label,
  setState
}: {
  panelRef: React.RefObject<HTMLElement | null>
  label: string
  setState: (action: SetStateAction<NativeChatSidePanelState>) => void
}): React.JSX.Element {
  const setWidth = (width: number | null): void =>
    setState((current) => (current.width === width ? current : { ...current, width }))
  const startResize = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) {
      return
    }
    const rect = panelRef.current?.getBoundingClientRect()
    if (!rect) {
      return
    }
    event.preventDefault()
    const handle = event.currentTarget
    const startX = event.clientX
    let dragging = false
    const previousCursor = document.body.style.cursor
    const previousSelect = document.body.style.userSelect
    const onMove = (move: PointerEvent): void => {
      if (!dragging && Math.abs(move.clientX - startX) <= DRAG_THRESHOLD_PX) {
        return
      }
      if (!dragging) {
        dragging = true
        handle.dataset.dragging = 'true'
        document.body.style.cursor = 'col-resize'
        document.body.style.userSelect = 'none'
      }
      setWidth(clampNativeChatSidePanelWidth(rect.right - move.clientX, window.innerWidth))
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
      aria-orientation="vertical"
      aria-label={label}
      className="group absolute top-0 bottom-0 -left-1 z-[15] flex w-2 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none"
      onPointerDown={startResize}
      onDoubleClick={() => setWidth(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          setWidth(null)
          return
        }
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
          return
        }
        event.preventDefault()
        const current = panelRef.current?.getBoundingClientRect().width ?? 0
        const delta = event.key === 'ArrowLeft' ? KEYBOARD_RESIZE_STEP_PX : -KEYBOARD_RESIZE_STEP_PX
        setWidth(clampNativeChatSidePanelWidth(current + delta, window.innerWidth))
      }}
    >
      <span className="h-9 w-0.5 rounded-full bg-transparent transition-colors group-hover:bg-chat-focus-ring group-focus-visible:bg-chat-focus-ring group-data-[dragging=true]:bg-chat-focus-ring" />
    </div>
  )
}
