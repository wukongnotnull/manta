import React from 'react'
import {
  CaretDown as ChevronDown,
  CaretRight as ChevronRight,
  ArrowClockwise as RefreshCw,
  SlidersHorizontal as Settings2
} from '@phosphor-icons/react'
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
import { formatTimeAgo, ProviderIcon } from '../../status-bar/usage/provider-usage-labels'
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
import { needsUsageRefresh } from '../../status-bar/usage/usage-row-actions'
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
    <div
      data-sidebar-usage-provider={p.provider}
      className={cn(
        'group rounded-lg border border-transparent transition-colors duration-150 ease-swift',
        expanded ? 'border-border/70 bg-card/70' : 'hover:bg-accent/55'
      )}
    >
      <div className="flex items-start gap-1 px-2 py-2">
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
          <span className="flex w-full min-w-0 flex-col gap-1.5 text-left">
            <div className="flex min-w-0 items-center gap-1.5">
              {placeholder ? (
                <span className="size-3.5 shrink-0" aria-hidden="true" />
              ) : expanded ? (
                <ChevronDown
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              ) : (
                <ChevronRight
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <ProviderIcon provider={p.provider} />
              <span className="min-w-0 truncate text-footnote font-medium text-foreground">
                {name}
              </span>
              {plan ? (
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-3xs font-medium text-muted-foreground">
                  {plan}
                </span>
              ) : null}

              {/* Right-aligned compact summary or non-usage status */}
              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                {hasUsage && (isCompact || expanded) ? (
                  headline ? (
                    <span className={cn('flex items-center gap-1.5', pulseClass)}>
                      <UsageBar
                        usedPercent={headline.window.usedPercent}
                        display={display}
                        tone="health"
                        className="h-[5px] w-12"
                      />
                      <UsageValue
                        usedPercent={headline.window.usedPercent}
                        display={display}
                        className="w-8 text-right text-xs font-medium text-foreground"
                      />
                    </span>
                  ) : p.prepaidBalance ? (
                    <span
                      className={cn('text-xs font-medium tabular-nums text-foreground', pulseClass)}
                    >
                      {formatPrepaidBalanceSummary(p.prepaidBalance)}
                    </span>
                  ) : null
                ) : !hasUsage ? (
                  <>
                    {state.statusLabel ? (
                      <span
                        className={cn(
                          'max-w-36 truncate text-2xs text-muted-foreground',
                          pulseClass
                        )}
                      >
                        {state.statusLabel}
                      </span>
                    ) : null}
                    {state.note ? <UsageNoteInfo note={state.note} /> : null}
                  </>
                ) : null}
              </div>
            </div>

            {/* Secondary detail line for API-key estimates / unavailable notes when collapsed */}
            {!hasUsage && !expanded && !isCompact && state.detail ? (
              <div className="pl-5 text-2xs text-muted-foreground">{state.detail}</div>
            ) : null}

            {/* Detailed mode primary progress bars (health-toned) when collapsed */}
            {showInlineBars ? (
              <div className={cn('space-y-1.5 pl-5', pulseClass)}>
                {sections.length > 0 ? (
                  <div className="space-y-1">
                    {sections.map((section) => {
                      const label = shortUsageLabel(p, section, false, t, poolContext)
                      const isBlocked = Boolean(blocked?.has(section.window))
                      const blockedTitle = isBlocked
                        ? formatBlockedUsageReason(p, blocked?.get(section.window), now, t)
                        : undefined
                      const scopedTitle = formatScopedUsageTitle(
                        p,
                        { ...section, label },
                        display,
                        t
                      )
                      return (
                        <div
                          key={section.label}
                          data-usage-window={section.label}
                          title={
                            scopedTitle && blockedTitle
                              ? `${scopedTitle}. ${blockedTitle}`
                              : (blockedTitle ?? scopedTitle)
                          }
                          className={cn('flex items-center gap-2', isBlocked && 'opacity-50')}
                        >
                          <span className="w-16 shrink-0 truncate text-2xs text-muted-foreground">
                            {label}
                          </span>
                          <UsageBar
                            usedPercent={section.window.usedPercent}
                            display={display}
                            tone={isBlocked ? 'plain' : 'health'}
                            className="h-[5px] flex-1"
                          />
                          <UsageValue
                            usedPercent={section.window.usedPercent}
                            display={display}
                            className="w-8 shrink-0 text-right text-2xs font-medium text-foreground"
                          />
                        </div>
                      )
                    })}
                  </div>
                ) : p.prepaidBalance ? (
                  <PrepaidBalanceRosterSummary balance={p.prepaidBalance} inset={false} />
                ) : null}
                {soonestReset ? (
                  <div className="text-3xs text-muted-foreground">{soonestReset}</div>
                ) : null}
              </div>
            ) : null}
          </span>
        </Button>

        {/* Trailing row actions (Sign in / Refresh) */}
        <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
          {showSignIn ? (
            <Button type="button" variant="secondary" size="xxs" onClick={onOpenAccounts}>
              {t('auto.components.status.bar.StatusBar.c35af53b73', 'Sign in')}
            </Button>
          ) : null}
          {!placeholder ? (
            <span
              className={cn(
                'inline-flex transition-opacity duration-150',
                isRefreshing || showAlwaysRefresh || expanded
                  ? 'opacity-100'
                  : 'can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100'
              )}
            >
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                disabled={isRefreshing}
                aria-label={t('sidebar.usage.refreshProvider', 'Refresh {{name}}', {
                  name
                })}
                onClick={onRefresh}
              >
                <RefreshCw className={cn('size-3', isRefreshing && 'animate-spin')} />
              </Button>
            </span>
          ) : null}
        </div>
      </div>

      {/* Inline expanded panel */}
      {expanded && !placeholder ? (
        <div className="space-y-2.5 border-t border-border/60 bg-muted/20 px-3 py-2.5">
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

          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2">
            <span className="min-w-0 truncate text-3xs text-muted-foreground">{updatedAgo}</span>
            {actionsAvailable ? (
              <Button type="button" variant="ghost-muted" size="xs" onClick={onOpenAccounts}>
                <Settings2 className="size-3" aria-hidden="true" />
                {t('sidebar.usage.manageInSettings', 'Manage in Settings')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
