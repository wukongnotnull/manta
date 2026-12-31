import type { ComponentProps, ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'
import { X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { SettingsBackButton } from './SettingsBackButton'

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
  back?: ComponentProps<typeof SettingsBackButton>
}

export function SettingsContentHeading({
  title,
  back
}: SettingsContentHeadingProps): React.JSX.Element {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {back ? <SettingsBackButton {...back} /> : null}
      <h2 className="min-w-0 truncate text-sm font-semibold" title={title}>
        {title}
      </h2>
    </div>
  )
}
