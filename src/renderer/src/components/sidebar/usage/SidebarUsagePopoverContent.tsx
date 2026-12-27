import React, { useMemo, useState } from 'react'
import {
  ChartBar as BarChart3,
  Gauge,
  ListBullets as LayoutList,
  List,
  ArrowClockwise as RefreshCw,
  Users
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { getUsageWindowSections } from '../../../../../shared/agent-usage/display/usage-provider-windows'
import { useResetCountdownClock } from '../../status-bar/usage/useResetCountdownClock'
import { UsageDisplayToggle } from '../../status-bar/usage/usage-meter'
import { UsageMachineSwitcher } from '../../status-bar/usage/UsageMachineSwitcher'
import type { SidebarAgentUsageController } from './use-sidebar-agent-usage'
import { SidebarUsageProviderRow } from './SidebarUsageProviderRow'

export function SidebarUsagePopoverContent({
  controller,
  projectScoped = false,
  onClose
}: {
  controller: SidebarAgentUsageController
  projectScoped?: boolean
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [expandedProvider, setExpandedProvider] = useState<ProviderRateLimits['provider'] | null>(
    null
  )

  const {
    actionsAvailable,
    anyFetching,
    canSignInFromUsageRow,
    handleOpenProviderAccounts,
    handleOpenStats,
    handleRefresh,
    handleRefreshProvider,
    isProviderRefreshing,
    isRefreshing,
    ownerUsage,
    rosterProviders,
    statusBarUsageMode,
    usageMachine,
    usagePercentageDisplay
  } = controller

  const resetTimes = useMemo(
    () =>
      rosterProviders.flatMap((provider) =>
        getUsageWindowSections(provider).map((section) => section.window?.resetsAt)
      ),
    [rosterProviders]
  )
  const now = useResetCountdownClock(resetTimes)
  const showMachineSwitcher = usageMachine.hasOtherMachines || usageMachine.pickedHostId !== null
  const isCompact = statusBarUsageMode === 'compact'
  const densityLabel = isCompact
    ? t('sidebar.usage.switchToDetailed', 'Switch to detailed view')
    : t('sidebar.usage.switchToCompact', 'Switch to compact view')
  const refreshBusy = isRefreshing || anyFetching

  return (
    <div className="flex flex-col text-popover-foreground">
      {/* Header */}
      <div className="border-b border-border/70 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-footnote font-semibold text-foreground">
            {t('sidebar.usage.title', 'Agent usage')}
          </span>
          <div className="flex items-center gap-1">
            <UsageDisplayToggle />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs"
                  aria-label={densityLabel}
                  aria-pressed={isCompact}
                  onClick={() =>
                    appStoreActions.setStatusBarUsageMode(isCompact ? 'verbose' : 'compact')
                  }
                >
                  {isCompact ? <LayoutList className="size-3.5" /> : <List className="size-3.5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={4}>
                {densityLabel}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs"
                  disabled={!actionsAvailable || refreshBusy}
                  aria-label={t(
                    'auto.components.status.bar.StatusBar.3325d996cb',
                    'Refresh rate limits'
                  )}
                  onClick={() => void handleRefresh()}
                >
                  <RefreshCw className={cn('size-3.5', refreshBusy && 'animate-spin')} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={4}>
                {t('sidebar.usage.refreshData', 'Refresh usage data')}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
        {showMachineSwitcher ? (
          <div className="mt-1.5 flex items-center">
            <UsageMachineSwitcher machine={usageMachine} standalone />
          </div>
        ) : null}
      </div>

      {/* Body */}
      <div className="max-h-[min(440px,calc(var(--radix-popover-content-available-height,600px)-92px))] overflow-y-auto p-1.5 scrollbar-sleek">
        {rosterProviders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 px-4 py-8 text-center">
            <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Gauge className="size-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-foreground">
                {t('sidebar.usage.emptyTitle', 'No active agents detected')}
              </p>
              <p className="text-2xs text-muted-foreground">
                {t(
                  'sidebar.usage.emptyDescription',
                  'Install an agent CLI or sign in to an AI provider account to track real-time usage.'
                )}
              </p>
            </div>
            {actionsAvailable ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleOpenProviderAccounts(null, onClose)}
              >
                {t('auto.components.status.bar.StatusBar.75ded02687', 'Manage Accounts…')}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-0.5">
            {rosterProviders.map((provider) => {
              const isExpanded = expandedProvider === provider.provider
              return (
                <SidebarUsageProviderRow
                  key={provider.provider}
                  provider={provider}
                  display={usagePercentageDisplay}
                  mode={statusBarUsageMode}
                  now={now}
                  expanded={isExpanded}
                  onToggleExpand={() =>
                    setExpandedProvider((current) =>
                      current === provider.provider ? null : provider.provider
                    )
                  }
                  isRefreshing={isProviderRefreshing(provider.provider)}
                  actionsAvailable={actionsAvailable}
                  canSignIn={canSignInFromUsageRow(provider.provider)}
                  ownerUsage={ownerUsage}
                  onRefresh={() => void handleRefreshProvider(provider.provider)}
                  onOpenAccounts={() => handleOpenProviderAccounts(provider.provider, onClose)}
                  onClosePopover={onClose}
                />
              )
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {actionsAvailable ? (
        <div className="flex items-center justify-between gap-2 border-t border-border/70 px-2 py-1.5">
          <UsageFooterAction
            projectScoped={projectScoped}
            onClick={() => handleOpenProviderAccounts(null, onClose)}
          >
            <Users className="size-3" aria-hidden="true" />
            {t('sidebar.usage.manageAccounts', 'Manage accounts')}
          </UsageFooterAction>
          <UsageFooterAction projectScoped={projectScoped} onClick={() => handleOpenStats(onClose)}>
            <BarChart3 className="size-3" aria-hidden="true" />
            {t('sidebar.usage.detailedStats', 'Detailed stats')}
          </UsageFooterAction>
        </div>
      ) : null}
    </div>
  )
}

function UsageFooterAction({
  projectScoped,
  onClick,
  children
}: {
  projectScoped: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const button = (
    <Button type="button" variant="ghost-muted" size="xs" onClick={onClick}>
      {children}
    </Button>
  )
  if (!projectScoped) {
    return button
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {t('sidebar.projectWindow.settingsOpensInMain', 'Settings (opens in main window)')}
      </TooltipContent>
    </Tooltip>
  )
}
