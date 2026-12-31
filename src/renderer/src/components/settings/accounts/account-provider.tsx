import { createContext, useContext, type ReactNode } from 'react'
import { CaretRight as ChevronRight, Users as UsersRound } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '../../ui/button'
import { Collapse } from '../../ui/collapse'
import { Collapsible, CollapsibleTrigger } from '../../ui/collapsible'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { useSettingsTargetReveal } from '../section-layout/settings-target-highlight'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { AccountUsageSummary } from './account-card-usage'
import { ProviderName, useAccountFilter } from './account-filter'
export { useAccountFilter }

export const ProviderDirectory = createContext<{
  expanded: string | null
  reveal: (id: string | null) => void
  all: boolean
  searchingSettings: boolean
  controls: (id: string) => ReactNode
} | null>(null)

export function AccountProvider({
  id,
  name,
  icon,
  title,
  current,
  count,
  matchedCount,
  limits,
  usageOnly = false,
  configured = !usageOnly,
  matches,
  description,
  action,
  headerAction,
  children
}: {
  id: string
  name: string
  icon: ReactNode
  title: ReactNode
  current?: string | null
  count?: number
  matchedCount?: number
  limits?: ProviderRateLimits | null
  usageOnly?: boolean
  configured?: boolean
  matches?: boolean
  description?: ReactNode
  action?: ReactNode
  headerAction?: ReactNode
  children: ReactNode
}): React.JSX.Element {
  const directory = useContext(ProviderDirectory)
  const { query, match } = useAccountFilter(name)
  const reveal = useSettingsTargetReveal<HTMLDivElement>(() => directory?.reveal(id))
  const t = useTranslate()
  if (!directory) {
    return (
      <SettingsGroup
        id={id}
        title={
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
        }
        description={description}
        action={action}
      >
        {children}
      </SettingsGroup>
    )
  }
  const searching = Boolean(query || directory.searchingSettings)
  const open = searching || directory.expanded === id
  const setup = !configured && !limits?.updatedAt
  const visible = !query || Boolean(matchedCount) || (matches ?? match())
  const listed = !setup || directory.all || open
  const panelId = `${id}-details`
  const summary = usageOnly ? t('accounts.directory.usageOnly', 'Usage only') : current
  const usage = open ? null : limits
  const describedBy = [summary && `${id}-summary`, usage && `${id}-usage`].filter(Boolean).join(' ')
  const NameTag = searching ? 'h3' : 'div'
  return (
    <Collapsible
      ref={reveal}
      id={id}
      open={open}
      onOpenChange={(next) => directory.reveal(next ? id : null)}
      data-provider-result={visible ? '' : undefined}
      data-provider-setup={setup ? '' : undefined}
      hidden={!visible}
      className="scroll-mt-6"
    >
      <Collapse open={listed} keepMounted className="-mx-2">
        <div className="px-2 py-1">
          <div
            className={cn(
              '-mx-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg px-2 py-2',
              !searching && 'cursor-pointer transition-colors hover:bg-control-ghost-hover'
            )}
            onClick={(event) => {
              const target = event.target
              // React bubbles clicks from portaled menus and dialogs here too.
              if (
                !searching &&
                target instanceof Element &&
                event.currentTarget.contains(target) &&
                !target.closest('button, a, input')
              ) {
                directory.reveal(open ? null : id)
              }
            }}
          >
            <div className="flex shrink-0 items-center gap-2">
              {!searching && (
                <CollapsibleTrigger asChild aria-controls={panelId}>
                  <Button
                    type="button"
                    variant="muted-field-icon"
                    size="icon-xs"
                    aria-labelledby={`${id}-name`}
                    aria-describedby={describedBy || undefined}
                  >
                    <ChevronRight
                      className={cn(
                        'size-4 transition-transform duration-150 motion-reduce:transition-none',
                        open && 'rotate-90'
                      )}
                    />
                  </Button>
                </CollapsibleTrigger>
              )}
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-foreground/[0.045]">
                {icon}
              </div>
            </div>
            <div className="min-w-24 flex-1 @min-[560px]/providers:min-w-40">
              <NameTag id={`${id}-name`} className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 text-sm leading-none font-medium [overflow-wrap:anywhere]">
                  {title}
                </span>
                {count !== undefined && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground tabular-nums">
                    <UsersRound
                      className={query ? 'size-3 @max-[250px]/providers:hidden' : 'size-3'}
                      aria-hidden="true"
                    />
                    <span aria-hidden={query ? true : undefined}>
                      {query && matchedCount !== undefined ? `${matchedCount}/${count}` : count}
                    </span>
                    <span role="status" aria-atomic="true" className="sr-only">
                      {query && matchedCount !== undefined
                        ? `${name} · ${t('accounts.search.resultsStatus', '{{value0}} of {{value1}} accounts', { value0: matchedCount, value1: count })}`
                        : null}
                    </span>
                  </span>
                )}
              </NameTag>
              {summary && (
                <div
                  id={`${id}-summary`}
                  title={summary}
                  className="mt-1 truncate text-2xs text-muted-foreground"
                >
                  {summary}
                </div>
              )}
            </div>
            {usage && (
              <div
                id={`${id}-usage`}
                className="flex min-w-0 justify-end text-muted-foreground @max-[560px]/providers:order-last @max-[560px]/providers:basis-full @max-[560px]/providers:justify-start @max-[560px]/providers:pl-18 @max-[280px]/providers:pl-0"
              >
                <AccountUsageSummary limits={usage} />
              </div>
            )}
            <div
              className={cn(
                'flex shrink-0 items-center justify-end gap-2 empty:hidden',
                !searching && '@min-[560px]/providers:min-w-14 @min-[560px]/providers:empty:flex'
              )}
            >
              {headerAction}
              {directory.controls(id)}
            </div>
          </div>
          <Collapse id={panelId} open={open} keepMounted className="-mx-2">
            <div className="px-2 pt-1 pb-3">
              <div
                className={cn(
                  'ml-3 border-l border-border/75 pl-3.5',
                  !searching && '@sm/providers:ml-11.5 @sm/providers:pl-6.5'
                )}
              >
                {(description || action) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 pb-3 text-settings-detail text-muted-foreground">
                    {description && <div className="min-w-0 flex-1 basis-60">{description}</div>}
                    {action}
                  </div>
                )}
                {/* Clips the first row's rule, as SettingsGroup does for a whole group. */}
                <div className="-mb-1 flow-root overflow-y-clip pb-1">
                  <div className="-mt-(--hairline)">
                    <ProviderName value={name}>{children}</ProviderName>
                  </div>
                </div>
              </div>
            </div>
          </Collapse>
        </div>
      </Collapse>
    </Collapsible>
  )
}
