import { IMAGE_VIEWER_ZOOM_STEP } from '@/components/editor/viewer-viewport/image-viewer-zoom'
import type { PanZoomViewport } from '@/components/editor/viewer-viewport/use-pan-zoom-viewport'

export type ImageNavigation = {
  position?: { index: number; count: number }
  onPrevious?: (() => void) | null
  onNext?: (() => void) | null
}

export type ImageViewerStep = {
  previous: (() => void) | null
  next: (() => void) | null
  index: number
  count: number
  blockedReason: string | null
}

export function imageViewerStep({
  position,
  onPrevious,
  onNext,
  blockedReason = null
}: ImageNavigation & { blockedReason?: string | null }): ImageViewerStep | null {
  if (!position || position.count <= 1 || (onPrevious === undefined && onNext === undefined)) {
    return null
  }
  return {
    previous: blockedReason ? null : (onPrevious ?? null),
    next: blockedReason ? null : (onNext ?? null),
    ...position,
    blockedReason
  }
}

const PAN_STEP_PX = 60
/** Shift+arrow pans this many ordinary steps at once. */
const LARGE_PAN_STEPS = 5
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
}

/** Keys on the focused media viewport: arrows pan a zoomed image, + − 0 zoom and fit. True when the key was used. */
export function handleImageViewportKey(
  event: React.KeyboardEvent<HTMLDivElement>,
  {
    panZoom,
    stepping
  }: {
    stepping?: boolean
    panZoom: Pick<PanZoomViewport, 'zoomBy' | 'fit' | 'isFitted' | 'canZoomIn' | 'canZoomOut'>
  }
): boolean {
  // Keys on a mark (move it) or inside the panel are theirs.
  if (event.target !== event.currentTarget || event.altKey || event.metaKey || event.ctrlKey) {
    return false
  }
  const arrow = ARROWS[event.key]
  if (stepping && arrow?.[0] && !event.shiftKey) {
    return false
  }
  if (arrow && !panZoom.isFitted) {
    const step = event.shiftKey ? PAN_STEP_PX * LARGE_PAN_STEPS : PAN_STEP_PX
    // The viewport's own wheel handling pans and keeps the image in bounds.
    event.currentTarget.dispatchEvent(
      new WheelEvent('wheel', {
        deltaX: arrow[0] * step,
        deltaY: arrow[1] * step,
        cancelable: true
      })
    )
    return true
  }
  if ((event.key === '+' || event.key === '=') && panZoom.canZoomIn) {
    panZoom.zoomBy(IMAGE_VIEWER_ZOOM_STEP)
    return true
  }
  if (event.key === '-' && panZoom.canZoomOut) {
    panZoom.zoomBy(1 / IMAGE_VIEWER_ZOOM_STEP)
    return true
  }
  if (event.key === '0') {
    panZoom.fit()
    return true
  }
  return false
}

export function handleImageStepKey(
  event: React.KeyboardEvent<HTMLDivElement>,
  step: Pick<ImageViewerStep, 'previous' | 'next'> | null
): boolean {
  if (!step || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) {
    return false
  }
  const go =
    event.key === 'ArrowLeft' ? step.previous : event.key === 'ArrowRight' ? step.next : null
  if (!go) {
    return false
  }
  event.preventDefault()
  go()
  return true
}
