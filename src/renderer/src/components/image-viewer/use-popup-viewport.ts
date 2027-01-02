import { usePanZoomViewport } from '@/components/editor/viewer-viewport/use-pan-zoom-viewport'
import type { PanZoomInsets, PanZoomSize } from '../../../../shared/document-preview/pan-zoom-view'

/** The edges of the viewer its floating controls cover: the top bar, and the dock at the bottom. */
const MEDIA_VIEWER_PAN_INSETS: PanZoomInsets = { top: 44, right: 0, bottom: 64, left: 0 }

/** The controls stacked under a video, from the bottom edge up, in px: the dock's margin, the dock
 *  (h-7 buttons, p-1, border), a gap, the playback bar (h-7 buttons, py-1, border), a gap, and
 *  the one-line notice row (h-6). The frame is fitted above all of them, so none is ever over the
 *  picture a capture reads. */
const MEDIA_VIEWER_VIDEO_CHROME_BOTTOM = 16 + 38 + 6 + 38 + 6 + 24

/** A video also clears its playback bar and notice row, which sit above the dock. */
const MEDIA_VIEWER_VIDEO_INSETS: PanZoomInsets = {
  top: 44,
  right: 0,
  bottom: MEDIA_VIEWER_VIDEO_CHROME_BOTTOM,
  left: 0
}

/** Margin kept around a fitted picture, inside the insets. */
const MEDIA_VIEWER_FIT_PADDING = 20

export function usePopupViewport({
  content,
  annotating = false,
  isVideo = false,
  onClickOutsideContent
}: {
  content: PanZoomSize | null
  annotating?: boolean
  isVideo?: boolean
  onClickOutsideContent?: () => void
}) {
  return usePanZoomViewport({
    content,
    contain: true,
    fitPadding: MEDIA_VIEWER_FIT_PADDING,
    insets: isVideo ? MEDIA_VIEWER_VIDEO_INSETS : MEDIA_VIEWER_PAN_INSETS,
    actualSizeClickZoom: 2,
    zoomedDragPans: !annotating,
    metaWheelZooms: true,
    onClickOutsideContent
  })
}
