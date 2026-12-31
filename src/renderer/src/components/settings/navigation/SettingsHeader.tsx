import type { ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'
import { ArrowLeft, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '../../ui/button'

export type SettingsSubPage = {
  title: string
  backLabel?: string
  onBack: () => void
}

type SettingsHeaderProps = {
  navigationToggle?: ReactNode
  title: string
  subPage?: SettingsSubPage
  hostPicker?: ReactNode
  onClose: () => void
}

export function SettingsHeader({
  navigationToggle,
  title,
  subPage,
  hostPicker,
  onClose
}: SettingsHeaderProps): React.JSX.Element {
  const t = useTranslate()
  const closeLabel = t('settings.breadcrumb.close', 'Close settings')
  const backLabel =
    subPage?.backLabel ?? t('settings.breadcrumb.back', 'Back to {{label}}', { label: title })
  const heading = subPage?.title ?? title
  return (
    <header
      className={cn(
        'relative flex shrink-0 items-center gap-2 border-b border-border bg-transparent px-5 py-3.5 text-footnote text-foreground',
        navigationToggle && 'px-3'
      )}
    >
      {navigationToggle}
      {subPage ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={subPage.onBack} aria-label={backLabel}>
              <ArrowLeft className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{backLabel}</TooltipContent>
        </Tooltip>
      ) : null}
      <h1 className="min-w-0 truncate text-sm font-semibold" title={heading}>
        {heading}
      </h1>
      <div
        className={cn('flex flex-1 items-center justify-end', hostPicker && 'min-w-16 sm:min-w-32')}
      >
        {hostPicker}
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={closeLabel}>
            <X className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{closeLabel}</TooltipContent>
      </Tooltip>
    </header>
  )
}
