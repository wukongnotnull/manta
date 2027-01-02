import {
  ArrowCounterClockwise as Reset,
  MagnifyingGlassPlus as ZoomIn,
  MagnifyingGlassMinus as ZoomOut
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { PanZoomViewport } from '@/components/editor/viewer-viewport/use-pan-zoom-viewport'
import { IMAGE_VIEWER_ZOOM_STEP } from '@/components/editor/viewer-viewport/image-viewer-zoom'
import { ImagePreviewArrows } from './ImagePreviewArrows'
import type { ImageViewerStep } from './image-viewer-keys'
import { ImageViewerFileActions, type ImageOriginal } from './ImageViewerFileActions'

function ZoomSteps({
  panZoom,
  pane = false
}: {
  panZoom: PanZoomViewport
  pane?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const style = pane
    ? ({ variant: 'ghost', size: 'icon-xs' } as const)
    : ({ variant: 'media-dock-ghost', size: 'icon-toolbar' } as const)
  const out = t('components.imageViewer.zoomOut', 'Zoom out')
  const fit = pane
    ? t('components.imageViewer.fitToView', 'Fit to view')
    : t('components.imageViewer.fit', 'Fit to screen')
  const zoomIn = t('components.imageViewer.zoomIn', 'Zoom in')
  return (
    <>
      <Button
        {...style}
        type="button"
        title={out}
        aria-label={out}
        disabled={!panZoom.canZoomOut}
        onClick={() => panZoom.zoomBy(1 / IMAGE_VIEWER_ZOOM_STEP)}
      >
        <ZoomOut size={14} />
      </Button>
      <Button
        {...style}
        type="button"
        title={fit}
        aria-label={fit}
        disabled={panZoom.isFitted}
        onClick={panZoom.fit}
      >
        <Reset size={14} />
      </Button>
      <Button
        {...style}
        type="button"
        title={zoomIn}
        aria-label={zoomIn}
        disabled={!panZoom.canZoomIn}
        onClick={() => panZoom.zoomBy(IMAGE_VIEWER_ZOOM_STEP)}
      >
        <ZoomIn size={14} />
      </Button>
    </>
  )
}

function ZoomToggle({
  panZoom,
  zoomLockedReason,
  compact
}: {
  panZoom: PanZoomViewport
  zoomLockedReason?: string | null
  compact: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const zoomPercent = Math.round(panZoom.scale * 100)
  const canToggleZoom = panZoom.scale > 0 && (!panZoom.isFitted || panZoom.canZoomIn)
  const toggleZoom = (): void => {
    if (!panZoom.isFitted) {
      panZoom.fit()
      return
    }
    if (zoomPercent === 100) {
      panZoom.zoomBy(2)
    } else {
      panZoom.showActualSize()
    }
  }
  const fitLabel = t('components.imageViewer.fitLabel', 'Fit')
  const zoomInLabel = t('components.imageViewer.zoomIn', 'Zoom in')
  const zoomLabel = panZoom.isFitted ? fitLabel : `${zoomPercent}%`
  // WCAG 2.5.3: accessible name includes the visible label text.
  const zoomActionLabel = t('components.imageViewer.zoomToggleLabel', '{{current}} — {{action}}', {
    current: zoomLabel,
    action: panZoom.isFitted ? zoomInLabel : fitLabel
  })
  const zoomClickZoomsIn = panZoom.isFitted || panZoom.zoom < 1 - 1e-3
  return (
    <Button
      type="button"
      variant="media-dock-ghost"
      size="toolbar"
      disabled={!canToggleZoom && !zoomLockedReason}
      aria-disabled={zoomLockedReason ? true : undefined}
      aria-label={zoomActionLabel}
      title={zoomLockedReason ?? zoomActionLabel}
      onClick={() => !zoomLockedReason && toggleZoom()}
    >
      {zoomClickZoomsIn ? (
        <ZoomIn aria-hidden className="size-3.5" />
      ) : (
        <ZoomOut aria-hidden className="size-3.5" />
      )}
      <span
        aria-live="polite"
        className={cn('min-w-7 text-center tabular-nums', compact && '@max-[22rem]/dock:sr-only')}
      >
        {zoomLabel}
      </span>
    </Button>
  )
}

export type ImageToolbarOptions = {
  step?: ImageViewerStep | null
  dockArrows?: boolean
  aboveSheet?: boolean
  zoomSteps?: boolean
  zoomLockedReason?: string | null
  notice?: string | null
  transport?: React.ReactNode
  tools?: React.ReactNode
  original?: ImageOriginal | null
  downloadName?: string
  actions?: React.ReactNode
}

export function ImageViewerToolbar({
  panZoom,
  toolbar
}: {
  panZoom: PanZoomViewport
  toolbar: ImageToolbarOptions | { footer: React.ReactNode }
}): React.JSX.Element {
  const t = useTranslate()
  if ('footer' in toolbar) {
    const percent = Math.round(panZoom.scale * 100)
    return (
      <div className="flex items-center gap-4 border-t px-4 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <ZoomSteps panZoom={panZoom} pane />
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="ml-1"
            onClick={panZoom.showActualSize}
            disabled={!percent || percent === 100}
            title={t('components.imageViewer.actualSize', 'Actual size')}
          >
            {percent ? `${percent}%` : '—'}
          </Button>
        </div>
        {toolbar.footer}
      </div>
    )
  }
  const {
    step,
    dockArrows,
    aboveSheet,
    zoomSteps,
    zoomLockedReason,
    notice,
    transport,
    tools,
    original,
    downloadName,
    actions
  } = toolbar
  const sideStep = !dockArrows && !step?.blockedReason ? step : null
  const counter = step ? (
    <span className="min-w-9 px-1 text-center text-xs whitespace-nowrap text-media-paper-foreground/85 tabular-nums">
      {t('components.imageViewer.imageIndex', '{{index}} / {{total}}', {
        index: step.index + 1,
        total: step.count
      })}
    </span>
  ) : null
  const dock = (
    <div
      className={cn(
        '@container/dock pointer-events-none absolute left-1/2 z-20 flex w-full max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-col items-center gap-1.5',
        aboveSheet ? 'bottom-3' : 'bottom-4'
      )}
    >
      {notice !== undefined ? (
        // Always there and always one line high, so the row it takes is kept clear of the frame
        // (a capture would read it) and a screen reader hears each change of words.
        <p
          role="status"
          title={notice ?? undefined}
          className={cn(
            'h-6 max-w-[min(32rem,100%)] truncate rounded-lg px-2.5 py-1 text-center text-xs leading-4 text-media-paper-foreground/85',
            notice && 'pointer-events-auto bg-media-surface shadow-floating backdrop-blur-md'
          )}
        >
          {notice ?? ''}
        </p>
      ) : null}
      {transport}
      <div
        role="group"
        aria-label={
          transport
            ? t('components.imageViewer.videoControls', 'Video controls')
            : t('components.imageViewer.controls', 'Image controls')
        }
        className="pointer-events-auto flex items-center gap-1 rounded-xl border border-media-surface-border bg-media-surface p-1 shadow-floating backdrop-blur-md @max-[22rem]/dock:gap-0.5"
      >
        {step && !sideStep ? (
          <ImagePreviewArrows
            onPrevious={step.previous}
            onNext={step.next}
            dock={{ counter, blockedReason: step.blockedReason }}
          />
        ) : (
          counter
        )}
        {zoomSteps ? (
          <ZoomSteps panZoom={panZoom} />
        ) : (
          <ZoomToggle
            panZoom={panZoom}
            zoomLockedReason={zoomLockedReason}
            compact={Boolean(step && !sideStep)}
          />
        )}
        {tools}
        {original !== undefined ? (
          <ImageViewerFileActions original={original} downloadName={downloadName} />
        ) : null}
        {actions}
      </div>
    </div>
  )
  return (
    <>
      {sideStep ? (
        <ImagePreviewArrows onPrevious={sideStep.previous} onNext={sideStep.next} />
      ) : null}
      {dock}
    </>
  )
}
