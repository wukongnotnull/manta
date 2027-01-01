import React from 'react'
import { CaretRight, ArrowClockwise } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { recomputeOn } from '@/lib/recompute-on'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { UsagePercentageDisplay } from '../../../../../shared/agent-usage/display/usage-percentage-display'
import type { StatusBarUsageMode } from '../../../../../shared/status-bar/status-bar-usage-mode'
import { createPoolGroupLabelIndex } from '../../../../../shared/agent-usage/display/grouped-usage-pool'
import { getBlockedUsageWindows } from '../../../../../shared/agent-usage/rate-limits/rate-limit-spent-windows'
import { formatPrepaidBalanceSummary } from '../../../../../shared/agent-usage/display/prepaid-balance-format'
import { formatTimeAgo } from '../../status-bar/usage/provider-usage-labels'
import { ProviderPanel } from '../../status-bar/usage/provider-usage-panel'
import { UsageBar, UsageValue } from '../../status-bar/usage/usage-meter'
import { formatPlanLabel } from '../../status-bar/usage/usage-roster-formatting'
import { getUsageRowProviderName } from '../../status-bar/usage/usage-chip-title'
import { getUsageRosterRowState } from '../../status-bar/usage/usage-roster-row-state'
import {
  getUsageHeadlineSection,
  shortUsageLabel,
  usedSections
} from '../../status-bar/usage/usage-headline-sections'
import { soonestResetLabel } from '../../status-bar/usage/usage-reset-caption'
import { formatScopedUsageTitle } from '../../status-bar/usage/usage-percentage-label'
import { formatBlockedUsageReason } from '../../status-bar/usage/usage-blocked-reason'
import { PrepaidBalanceRosterSummary } from '../../status-bar/usage/PrepaidBalanceDetails'
import { UsageNoteInfo } from '../../status-bar/usage/UsageNoteInfo'
import { isOwnerNotSetUpPlaceholder } from '../../status-bar/usage/owner-usage-rate-limits'
import {
  canRefreshProviderUsage,
  needsUsageRefresh
} from '../../status-bar/usage/usage-row-actions'
import type { OwnerUsageRateLimits } from '../../status-bar/usage/use-owner-usage-rate-limits'
import { getAccountOwnerKey } from '../../status-bar/accounts/owner-account-rows'
import { SidebarUsageClaudeActions } from './SidebarUsageClaudeActions'
import { SidebarUsageCodexActions } from './SidebarUsageCodexActions'
import { SidebarUsageAntigravityActions } from './SidebarUsageAntigravityActions'

type SidebarUsageProviderRowProps = {
  provider: ProviderRateLimits
  display: UsagePercentageDisplay
  mode: StatusBarUsageMode
  now: number
  expanded: boolean
  onToggleExpand: () => void
  isRefreshing: boolean
  actionsAvailable: boolean
  canSignIn: boolean
  ownerUsage: OwnerUsageRateLimits
  onRefresh: () => void
  onOpenAccounts: () => void
  onClosePopover: () => void
}

export function SidebarUsageProviderRow({
  provider: p,
  display,
  mode,
  now,
  expanded,
  onToggleExpand,
  isRefreshing,
  actionsAvailable,
  canSignIn,
  ownerUsage,
  onRefresh,
  onOpenAccounts,
  onClosePopover
}: SidebarUsageProviderRowProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const sections = usedSections(p, t)
  const hasUsage = sections.length > 0 || Boolean(p.prepaidBalance)
  const state = getUsageRosterRowState(p, hasUsage, t, mode)
  const placeholder = isOwnerNotSetUpPlaceholder(p)
  const name = getUsageRowProviderName(p)
  const plan = formatPlanLabel(p.planType, p.provider)
  const isCompact = mode === 'compact'
  const showInlineBars = hasUsage && !isCompact && !expanded
  const blocked = showInlineBars ? getBlockedUsageWindows(p) : null
  const soonestReset = showInlineBars
    ? soonestResetLabel(sections, now, intlLocale, t, blocked)
    : null
  const poolContext = showInlineBars
    ? {
        poolLabels: createPoolGroupLabelIndex(p.buckets ?? []),
        bucketNames: p.buckets?.length ? new Set(p.buckets.map((bucket) => bucket.name)) : undefined
      }
    : undefined
  const headline = hasUsage && (isCompact || expanded) ? getUsageHeadlineSection(p, t) : null
  const showSignIn = actionsAvailable && state.kind === 'sign-in' && canSignIn
  const showAlwaysRefresh = !placeholder && needsUsageRefresh(p, now)
  const pulseClass = isRefreshing ? 'animate-pulse motion-reduce:animate-none' : undefined
  const hasInlineAccountActions =
    actionsAvailable &&
    ownerUsage.owner !== null &&
    !placeholder &&
    (p.provider === 'claude' || p.provider === 'codex' || p.provider === 'antigravity')

  const updatedAgo = p.updatedAt
    ? t('auto.components.status.bar.tooltip.updatedAgo', 'Updated {{time}}', {
        time: recomputeOn([now], () => formatTimeAgo(p.updatedAt, t))
      })
    : t('auto.components.status.bar.tooltip.notYetUpdated', 'Not yet updated')

  return (
    <div data-sidebar-usage-provider={p.provider}>
      <div className="group flex items-start gap-1 rounded-lg pr-1.5 hover:bg-control-ghost-hover">
        <Button
          type="button"
          variant="hit-zone"
          size="inlineInherit"
          aria-expanded={placeholder ? undefined : expanded}
          onClick={() => {
            if (placeholder) {
              onOpenAccounts()
            } else {
              onToggleExpand()
            }
          }}
          className="min-w-0 flex-1"
        >
          <span className="flex w-full min-w-0 flex-col pl-2.25 text-left text-control-xs leading-4 text-muted-foreground">
            <span className="flex h-8 min-w-0 items-center gap-1.5">
              <CaretRight
                className={cn(
                  'size-2.75 text-control-placeholder motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-swift',
                  placeholder && 'invisible',
                  expanded && 'rotate-90'
                )}
                aria-hidden="true"
              />
              <span
                className="truncate text-settings-detail font-medium text-foreground"
                title={name}
              >
                {name}
              </span>
              {plan ? (
                <span
                  className="max-w-20 truncate rounded-sm bg-control-secondary px-1.5 py-px"
                  title={plan}
                >
                  {plan}
                </span>
              ) : null}

              {headline ? (
                <span className={cn('ml-auto flex shrink-0 items-center gap-2', pulseClass)}>
                  <UsageBar
                    usedPercent={headline.window.usedPercent}
                    display={display}
                    tone="health"
                    className="h-1.5 w-12 bg-control-ghost-hover"
                  />
                  <UsageValue
                    usedPercent={headline.window.usedPercent}
                    display={display}
                    className="w-8.5 text-right"
                  />
                </span>
              ) : p.prepaidBalance && !showInlineBars ? (
                <span className={cn('ml-auto truncate tabular-nums', pulseClass)}>
                  {formatPrepaidBalanceSummary(p.prepaidBalance)}
                </span>
              ) : !hasUsage ? (
                <span className={cn('ml-auto flex min-w-0 items-center gap-1', pulseClass)}>
                  {state.statusLabel ? (
                    <span
                      className="max-w-40 truncate text-xs text-control-placeholder"
                      title={state.statusLabel}
                    >
                      {state.statusLabel}
                    </span>
                  ) : null}
                  {state.note ? <UsageNoteInfo note={state.note} /> : null}
                </span>
              ) : null}
            </span>

            {!hasUsage && !expanded && !isCompact && state.detail ? (
              <span className="pb-2 pl-4.25 text-control-placeholder">{state.detail}</span>
            ) : null}

            {showInlineBars ? (
              <span className={cn('pb-2 pl-4.25', pulseClass)}>
                {sections.length > 0 ? (
                  sections.map((section) => {
                    const label = shortUsageLabel(p, section, false, t, poolContext)
                    const isBlocked = Boolean(blocked?.has(section.window))
                    const blockedTitle = isBlocked
                      ? formatBlockedUsageReason(p, blocked?.get(section.window), now, t)
                      : undefined
                    const scopedTitle = formatScopedUsageTitle(p, { ...section, label }, display, t)
                    return (
                      <span
                        key={section.label}
                        data-usage-window={section.label}
                        title={
                          scopedTitle && blockedTitle
                            ? `${scopedTitle}. ${blockedTitle}`
                            : (blockedTitle ?? scopedTitle)
                        }
                        className={cn('flex items-center gap-2 py-0.75', isBlocked && 'opacity-50')}
                      >
                        <span className="w-19 shrink-0 truncate">{label}</span>
                        <UsageBar
                          usedPercent={section.window.usedPercent}
                          display={display}
                          tone={isBlocked ? 'plain' : 'health'}
                          className="h-1.5 flex-1 bg-control-ghost-hover"
                        />
                        <UsageValue
                          usedPercent={section.window.usedPercent}
                          display={display}
                          className="w-8.5 shrink-0 text-right"
                        />
                      </span>
                    )
                  })
                ) : p.prepaidBalance ? (
                  <PrepaidBalanceRosterSummary balance={p.prepaidBalance} inset={false} />
                ) : null}
                {soonestReset ? (
                  <span className="block pt-1 pb-0.5 text-control-placeholder">{soonestReset}</span>
                ) : null}
              </span>
            ) : null}
          </span>
        </Button>

        <div className="flex h-8 shrink-0 items-center gap-1">
          {showSignIn ? (
            <Button
              type="button"
              variant="link-underlined"
              size="inlineText"
              onClick={onOpenAccounts}
            >
              {t('auto.components.status.bar.StatusBar.c35af53b73', 'Sign in')}
            </Button>
          ) : null}
          {!placeholder ? (
            <span
              className={cn(
                'inline-flex motion-safe:transition-opacity',
                isRefreshing || showAlwaysRefresh || expanded
                  ? 'opacity-100'
                  : 'can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100'
              )}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-xxs"
                disabled={!actionsAvailable || isRefreshing || !canRefreshProviderUsage(p.provider)}
                aria-label={t('sidebar.usage.refreshProvider', 'Refresh {{name}}', {
                  name
                })}
                onClick={onRefresh}
              >
                <ArrowClockwise
                  className={cn(
                    'size-2.75 text-control-placeholder',
                    isRefreshing && 'motion-safe:animate-spin'
                  )}
                />
              </Button>
            </span>
          ) : null}
        </div>
      </div>

      {expanded && !placeholder ? (
        <div className="space-y-2 pr-2 pb-2 pl-6.5">
          <ProviderPanel
            p={p}
            embedded
            usagePercentageDisplay={display}
            showResetCredits={!hasInlineAccountActions}
          />

          {hasInlineAccountActions && ownerUsage.owner ? (
            p.provider === 'claude' ? (
              <SidebarUsageClaudeActions
                key={getAccountOwnerKey(ownerUsage.owner)}
                claude={p}
                ownerUsage={ownerUsage}
                owner={ownerUsage.owner}
                onClosePopover={onClosePopover}
              />
            ) : p.provider === 'codex' ? (
              <SidebarUsageCodexActions
                key={getAccountOwnerKey(ownerUsage.owner)}
                codex={p}
                ownerUsage={ownerUsage}
                owner={ownerUsage.owner}
              />
            ) : (
              <SidebarUsageAntigravityActions
                key={getAccountOwnerKey(ownerUsage.owner)}
                antigravity={p}
                ownerUsage={ownerUsage}
                owner={ownerUsage.owner}
              />
            )
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-x-1">
            <span className="text-control-xs text-control-placeholder">{updatedAgo}</span>
            {actionsAvailable ? (
              <Button type="button" variant="ghost" size="xs" onClick={onOpenAccounts}>
                {t('sidebar.usage.manageInSettings', 'Manage in Settings')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
