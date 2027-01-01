import React, { useMemo, useState } from 'react'
import { Gauge, ListBullets, List, ArrowClockwise } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { menuSeparatorVariants } from '@/components/ui/menu-item'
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
    <div
      data-usage-palette="menu"
      className="flex max-h-(--radix-popover-content-available-height) flex-col [--foreground:var(--popover-foreground)]"
    >
      <div className="shrink-0 px-2.5 pt-2 pb-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 truncate text-footnote font-medium">
            {t('sidebar.usage.title', 'Agent usage')}
          </span>
          <div className="flex items-center gap-0.5 in-data-[suppress-initial-focus-ring]:[--cds-focus-glow:transparent]">
            <UsageDisplayToggle variant="ghost" />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={densityLabel}
                  aria-pressed={isCompact}
                  onClick={() =>
                    appStoreActions.setStatusBarUsageMode(isCompact ? 'verbose' : 'compact')
                  }
                >
                  {isCompact ? (
                    <ListBullets className="size-3.25" />
                  ) : (
                    <List className="size-3.25" />
                  )}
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
                  variant="ghost"
                  size="icon-sm"
                  disabled={!actionsAvailable || refreshBusy}
                  aria-label={t(
                    'auto.components.status.bar.StatusBar.3325d996cb',
                    'Refresh rate limits'
                  )}
                  onClick={() => void handleRefresh()}
                >
                  <ArrowClockwise
                    className={cn('size-3.25', refreshBusy && 'motion-safe:animate-spin')}
                  />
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

      <div className={menuSeparatorVariants()} aria-hidden="true" />
      <div className="max-h-[470px] overflow-y-auto overscroll-contain px-1.25 py-0.5 scrollbar-sleek">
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
          </div>
        ) : (
          rosterProviders.map((provider) => (
            <SidebarUsageProviderRow
              key={provider.provider}
              provider={provider}
              display={usagePercentageDisplay}
              mode={statusBarUsageMode}
              now={now}
              expanded={expandedProvider === provider.provider}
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
          ))
        )}
      </div>

      {actionsAvailable ? (
        <>
          <div className={menuSeparatorVariants()} aria-hidden="true" />
          <div className="flex shrink-0 flex-wrap items-center justify-between px-1.5 py-1">
            <UsageFooterAction
              projectScoped={projectScoped}
              onClick={() => handleOpenProviderAccounts(null, onClose)}
            >
              {t('sidebar.usage.manageAccounts', 'Manage accounts')}
            </UsageFooterAction>
            <UsageFooterAction
              projectScoped={projectScoped}
              onClick={() => handleOpenStats(onClose)}
            >
              {t('sidebar.usage.detailedStats', 'Detailed stats')}
            </UsageFooterAction>
          </div>
        </>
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
    <Button type="button" variant="ghost" size="sm" onClick={onClick}>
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
