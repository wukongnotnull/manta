import { useComposedRefs } from 'radix-ui/internal'
import type { PanZoomViewport } from '@/components/editor/viewer-viewport/use-pan-zoom-viewport'
import { useViewerZoomCommands } from '@/components/editor/viewer-viewport/use-viewer-zoom-commands'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { PanZoomSize } from '../../../../shared/document-preview/pan-zoom-view'
import { copyImageAsPng } from './ImageViewerFileActions'
import { ImageViewerToolbar, type ImageToolbarOptions } from './ImageViewerToolbar'
import { ImageViewerTopBar } from './ImageViewerTopBar'
import { handleImageViewportKey } from './image-viewer-keys'

const CURSOR_CLASS = {
  'zoom-in': 'cursor-zoom-in',
  'zoom-out': 'cursor-zoom-out',
  grab: 'cursor-grab',
  grabbing: 'cursor-grabbing'
} as const

type ImageViewerProps = {
  src: string | null
  title: string
  size: PanZoomSize | null
  panZoom: PanZoomViewport
  background?: string
  onLoad?: React.ReactEventHandler<HTMLImageElement>
  onError?: React.ReactEventHandler<HTMLImageElement>
} & (
  | { variant: 'pane'; footer: React.ReactNode }
  | {
      variant: 'popup'
      onClose: () => void
      closeLabel?: string
      header?: React.ReactNode
      toolbar: ImageToolbarOptions
      className?: string
      onWheelCapture?: React.WheelEventHandler<HTMLDivElement>
      viewportProps?: React.ComponentPropsWithRef<'div'> &
        Record<`data-${string}`, string | undefined>
      overlay?: React.ReactNode
      video?: React.ReactNode
      fallback?: React.ReactNode
      loadingFallback?: React.ReactNode
      animateSwap?: boolean
      hideCursor?: boolean
    }
)

export function ImageViewer(props: ImageViewerProps): React.JSX.Element {
  const t = useTranslate()
  const { src, title, size, panZoom, background, onLoad, onError } = props
  const popup = props.variant === 'popup' ? props : null
  const { canvasHandlers, setCanvas, offset, scale } = panZoom
  const ref = useComposedRefs(setCanvas, popup?.viewportProps?.ref)
  useViewerZoomCommands(panZoom, popup ? 'popup' : 'pane')
  const cursor = popup?.hideCursor ? null : panZoom.cursor
  const imageCursor = popup && (cursor === 'zoom-in' || cursor === 'zoom-out')
  const positioned = size !== null && offset !== null
  const viewport = (
    <div
      data-testid="pan-zoom-image-canvas"
      data-image-viewport=""
      tabIndex={popup ? 0 : undefined}
      aria-label={popup ? title : undefined}
      onKeyDown={(event) => {
        if (
          popup &&
          handleImageViewportKey(event, { panZoom, stepping: Boolean(popup.toolbar.step) })
        ) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      {...canvasHandlers}
      {...popup?.viewportProps}
      ref={ref}
      className={cn(
        'relative size-full touch-none overflow-hidden outline-none',
        !popup && 'bg-muted/20',
        src && cursor && !imageCursor && CURSOR_CLASS[cursor]
      )}
    >
      {src ? (
        <div
          className={cn(
            'absolute top-0 left-0',
            imageCursor && CURSOR_CLASS[cursor],
            popup?.animateSwap && 'media-stage-crossfade'
          )}
          style={
            positioned
              ? {
                  backgroundColor: background,
                  width: size.width * scale,
                  height: size.height * scale,
                  transform: `translate(${offset.x}px, ${offset.y}px)`
                }
              : { width: 1, height: 1, visibility: 'hidden' }
          }
        >
          {popup?.video ?? (
            <img
              src={src}
              alt={title}
              draggable={false}
              onLoad={onLoad}
              onError={onError}
              className={cn(
                'pointer-events-none size-full max-w-none select-none',
                popup && 'rounded-md shadow-floating ring-1 ring-black/10 dark:ring-white/10'
              )}
            />
          )}
          {positioned ? popup?.overlay : null}
        </div>
      ) : null}
      {popup && !src ? (
        <div className="flex size-full items-center justify-center">{popup.fallback}</div>
      ) : null}
      {popup?.loadingFallback ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {popup.loadingFallback}
        </div>
      ) : null}
    </div>
  )
  if (props.variant === 'pane') {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <ContextMenu>
          <ContextMenuTrigger asChild disabled={!size || !src}>
            <div className="relative min-h-0 flex-1">{viewport}</div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem
              onSelect={() => src && size && void copyImageAsPng({ src, size, background })}
            >
              {t('auto.components.browser.pane.BrowserPane.copyImage', 'Copy Image')}
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
        <ImageViewerToolbar panZoom={panZoom} toolbar={{ footer: props.footer }} />
      </div>
    )
  }
  return (
    <>
      <ImageViewerTopBar title={title} onClose={props.onClose} closeLabel={props.closeLabel}>
        {props.header}
      </ImageViewerTopBar>
      <div className={props.className ?? 'absolute inset-0'} onWheelCapture={props.onWheelCapture}>
        {viewport}
        <ImageViewerToolbar panZoom={panZoom} toolbar={props.toolbar} />
      </div>
    </>
  )
}
