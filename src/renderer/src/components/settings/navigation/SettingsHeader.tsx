import type { ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'
import { ArrowLeft, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'

type SettingsHeaderProps = {
  navigationToggle?: ReactNode
  hostPicker?: ReactNode
  onClose: () => void
}

export function SettingsHeader({
  navigationToggle,
  hostPicker,
  onClose
}: SettingsHeaderProps): React.JSX.Element {
  const t = useTranslate()
  const closeLabel = t('settings.breadcrumb.close', 'Close settings')
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-border px-5 py-3.5 text-footnote text-foreground">
      <h1 className="shrink-0 text-sm font-semibold">
        {t('settings.breadcrumb.settings', 'Settings')}
      </h1>
      <div className="flex min-w-0 flex-1 items-center justify-end">{hostPicker}</div>
      {navigationToggle}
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

export type SettingsContentHeadingProps = {
  title: string
  back?: { label: string; onBack: () => void }
}

export function SettingsContentHeading({
  title,
  back
}: SettingsContentHeadingProps): React.JSX.Element {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <h2 className="min-w-0 truncate text-sm font-semibold" title={title}>
        {title}
      </h2>
      {back ? (
        <Button
          type="button"
          variant="ghost"
          size="toolbar"
          className="h-auto min-h-7 max-w-1/2 text-muted-foreground"
          onClick={back.onBack}
          title={back.label}
        >
          <ArrowLeft className="size-3.5" />
          <span className="line-clamp-2 text-start wrap-anywhere whitespace-normal">
            {back.label}
          </span>
        </Button>
      ) : null}
    </div>
  )
}
