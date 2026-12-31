import type { ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'
import { CaretRight as ChevronRight, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BreadcrumbButton } from '../../ui/breadcrumb-button'
import { Button } from '../../ui/button'

type SettingsHeaderProps = {
  navigationToggle?: ReactNode
  title: string
  subPageTitle?: string
  hostPicker?: ReactNode
  /** Return to General from any page. */
  onRoot?: () => void
  /** The middle crumb: back from a sub-page to its section. */
  onParent: () => void
  onClose: () => void
}

export function SettingsHeader({
  navigationToggle,
  title,
  subPageTitle,
  hostPicker,
  onRoot,
  onParent,
  onClose
}: SettingsHeaderProps): React.JSX.Element {
  const t = useTranslate()
  const closeLabel = t('settings.breadcrumb.close', 'Close settings')
  const rootLabel = t('settings.breadcrumb.settings', 'Settings')
  const separator = <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
  return (
    <header
      className={cn(
        '@container/header relative flex shrink-0 items-center gap-2 border-b border-border bg-transparent px-5 py-3.5 text-footnote text-foreground',
        navigationToggle && 'px-3'
      )}
    >
      {navigationToggle}
      <nav
        aria-label={t('settings.breadcrumb.label', 'Settings breadcrumb')}
        className="flex min-w-0 items-center gap-2"
      >
        <span className="flex shrink-0 items-center gap-2 @max-sm/header:hidden">
          {onRoot ? (
            <BreadcrumbButton onClick={onRoot}>{rootLabel}</BreadcrumbButton>
          ) : (
            <span className="text-muted-foreground">{rootLabel}</span>
          )}
          {separator}
        </span>
        {subPageTitle ? (
          <>
            <BreadcrumbButton className="max-w-[50%]" onClick={onParent}>
              {title}
            </BreadcrumbButton>
            {separator}
          </>
        ) : null}
        <span aria-current="page" className="truncate text-sm font-semibold">
          {subPageTitle ?? title}
        </span>
      </nav>
      <div className="ml-auto flex min-w-0 items-center gap-2">{hostPicker}</div>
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
