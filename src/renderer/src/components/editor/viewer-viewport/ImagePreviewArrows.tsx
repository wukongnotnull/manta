import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

export function ImagePreviewArrows({
  onPrevious,
  onNext,
  dock
}: {
  onPrevious?: (() => void) | null
  onNext?: (() => void) | null
  dock?: { counter: React.ReactNode; blockedReason: string | null }
}): React.JSX.Element {
  const t = useTranslate()
  const arrow = (direction: 'previous' | 'next') => {
    const previous = direction === 'previous'
    const step = previous ? onPrevious : onNext
    const label = previous
      ? t('auto.components.editor.PanZoomImageDialog.previous', 'Previous image')
      : t('auto.components.editor.PanZoomImageDialog.next', 'Next image')
    const Icon = previous ? CaretLeft : CaretRight
    return (
      <Button
        type="button"
        variant={dock ? 'media-dock-ghost' : 'media-tool'}
        size={dock ? 'icon-toolbar' : 'icon-lg'}
        className={dock ? undefined : 'pointer-events-auto rounded-full shadow-floating'}
        data-image-step={direction}
        aria-label={label}
        aria-keyshortcuts={previous ? 'ArrowLeft' : 'ArrowRight'}
        title={dock?.blockedReason ?? label}
        aria-disabled={!step}
        onClick={() => step?.()}
      >
        <Icon aria-hidden className={dock ? 'size-4' : 'size-5'} />
      </Button>
    )
  }
  return (
    <div
      className={
        dock
          ? 'contents'
          : 'pointer-events-none absolute inset-x-3 top-1/2 z-10 flex -translate-y-1/2 justify-between sm:inset-x-5'
      }
    >
      {arrow('previous')}
      {dock?.counter}
      {arrow('next')}
    </div>
  )
}
