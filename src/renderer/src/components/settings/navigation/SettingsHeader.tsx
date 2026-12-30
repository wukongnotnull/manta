import type { ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'
import { CaretRight as ChevronRight, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BreadcrumbButton } from '../../ui/breadcrumb-button'
import { Button } from '../../ui/button'

type SettingsHeaderProps = {
  navigationToggle?: ReactNode
  groupTitle?: string
  title: string
  subPageTitle?: string
  hostPicker?: ReactNode
  /** Retained for caller compatibility; modal header hairline is always shown per manta-ui. */
  scrollElement?: HTMLElement | null
  /** The root crumb: back to the top-level Settings overview. */
  onRoot?: () => void
  /** The group crumb: back to the section group overview (e.g. Project Settings). */
  onGroup?: () => void
  /** The middle crumb: back from a sub-page to its section. */
  onParent: () => void
  onClose: () => void
}

export function SettingsHeader({
  navigationToggle,
  groupTitle,
  title,
  subPageTitle,
  hostPicker,
  onRoot,
  onGroup,
  onParent,
  onClose
}: SettingsHeaderProps): React.JSX.Element {
  const t = useTranslate()
  const closeLabel = t('settings.breadcrumb.close', 'Close settings')
  const rootLabel = t('settings.breadcrumb.settings', 'Settings')
  const hasNestedCrumb = Boolean(groupTitle || subPageTitle)
  const separator = <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
  return (
    <header
      className={cn(
        '@container/header relative flex shrink-0 items-center gap-2 border-b border-border bg-transparent px-5 py-3.5 text-footnote text-foreground',
        navigationToggle && 'px-3'
      )}
    >
      {navigationToggle}
      {hasNestedCrumb ? (
        <nav
          aria-label={t('settings.breadcrumb.label', 'Settings breadcrumb')}
          className="flex min-w-0 items-center gap-2"
        >
          <span
            className={cn(
              'flex shrink-0 items-center gap-2 @max-[12rem]/header:hidden',
              '@max-2xl/header:hidden'
            )}
          >
            {onRoot ? (
              <BreadcrumbButton onClick={onRoot}>{rootLabel}</BreadcrumbButton>
            ) : (
              <span className="text-muted-foreground">{rootLabel}</span>
            )}
            {separator}
          </span>
          {groupTitle ? (
            <span
              className={cn(
                'flex min-w-0 items-center gap-2',
                subPageTitle && '@max-3xl/header:hidden'
              )}
            >
              {onGroup ? (
                <BreadcrumbButton onClick={onGroup}>{groupTitle}</BreadcrumbButton>
              ) : (
                <span className="truncate text-muted-foreground">{groupTitle}</span>
              )}
              {separator}
            </span>
          ) : null}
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
      ) : (
        <h2 className="m-0 truncate text-[15.5px] leading-snug font-semibold text-foreground">
          {rootLabel}
        </h2>
      )}
      <div className="ml-auto flex min-w-0 items-center gap-2">{hostPicker}</div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label={closeLabel}>
            <X className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{closeLabel}</TooltipContent>
      </Tooltip>
    </header>
  )
}
