import { X } from '@phosphor-icons/react'
import { hasCustomTitleBar, hasMacTrafficLights } from '@/app-shell/chrome/app-window-chrome'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'

export function ImageViewerTopBar({
  title,
  closeLabel,
  onClose,
  children
}: {
  title: string
  closeLabel?: string
  onClose: () => void
  children?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const label = closeLabel ?? t('components.imageViewer.close', 'Close')
  const isFullScreen = useAppStoreKey('isFullScreen')
  const reserveMacTrafficLights = hasMacTrafficLights && !isFullScreen
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 z-20 flex h-11 items-center gap-2 pr-3',
        reserveMacTrafficLights ? 'pl-0' : 'pl-4'
      )}
    >
      {reserveMacTrafficLights ? <div className="titlebar-traffic-light-pad" aria-hidden /> : null}
      <div
        className="pointer-events-auto min-w-0 truncate text-xs font-medium text-media-canvas-foreground/80"
        title={title}
      >
        {title}
      </div>
      <div className="flex-1" />
      {children}
      <span className="pointer-events-auto">
        <Button
          type="button"
          onClick={onClose}
          aria-label={label}
          title={label}
          variant="media-tool"
          size="icon-sm"
        >
          <X className="size-3.5" />
        </Button>
      </span>
      {hasCustomTitleBar ? <div className="window-controls-titlebar-spacer" aria-hidden /> : null}
    </div>
  )
}
