import React, { useEffect, useState } from 'react'
import { runWithFinally } from '@/lib/run-with-finally'
import { useTranslate } from '@/i18n/use-translate'
import type { AccountOwner } from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { emptyClaudeAccountsState } from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import {
  claudeRemoteWslDefaultUnavailableMessage,
  selectClaudeProviderAccount
} from '@/runtime/provider-accounts/observations/runtime-provider-account-selection'
import {
  getWindowsTerminalCapabilityOwnerKey,
  useWindowsTerminalCapabilities
} from '@/runtime/hosts/capabilities/windows-terminal-capabilities'
import { handleRunningClaudeSessionsAfterSwitchLazily } from '@/lib/provider-accounts/claude-account-switch-prompt'
import { appStoreActions } from '@/store/actions'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { OwnerUsageRateLimits } from '../../status-bar/usage/use-owner-usage-rate-limits'
import { useClaudeSwitcherState } from '../../status-bar/accounts/use-claude-switcher-state'
import { useProviderAccountList } from '../../status-bar/accounts/use-provider-account-list'
import { getOwnerAccountRows } from '../../status-bar/accounts/owner-account-rows'
import { claudeSwitcherScope } from '../../status-bar/accounts/claude-switcher-scope'
import {
  claudeAccountCardSignIn,
  toastClaudeSwitchFailure,
  useClaudeAccountSignIn,
  useOpenClaudeAccountSettings
} from '../../status-bar/accounts/claude-account-card-sign-in'
import { useClaudeResetSlots } from '../../status-bar/accounts/claude-reset-slots'
import {
  claudeRowUsageId,
  getStatusBarPreferredWslDistro,
  shouldIncludeSettingsWslRuntime,
  toCodexStatusRuntimeTarget,
  type ClaudeStatusSwitchGroup,
  type CodexStatusRuntimeTarget
} from '../../status-bar/accounts/status-bar-runtime-targets'
import {
  buildClaudeStatusSwitchGroups,
  getClaudeStatusActiveId,
  getClaudeStatusRuntimeKey,
  normalizeClaudeStatusRuntimeTarget,
  resolveClaudeStatusAccountState
} from '../../status-bar/accounts/status-bar-claude-accounts'
import { renderClaudeRowUsage } from '../../status-bar/accounts/AccountUsageGauge'
import { AccountRuntimeToggle } from '../../status-bar/composition/StatusBarAccountControls'
import { InlineUsageSignInAction } from '../../status-bar/usage/InlineProviderUsage'
import { SidebarUsageAccountRow } from './SidebarUsageAccountRow'

const EMPTY_CLAUDE_ACCOUNTS = emptyClaudeAccountsState()

export function SidebarUsageClaudeActions({
  claude,
  ownerUsage,
  owner,
  onClosePopover
}: {
  claude: ProviderRateLimits
  ownerUsage: OwnerUsageRateLimits
  owner: AccountOwner
  onClosePopover: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [isSwitching, setIsSwitching] = useState(false)
  const {
    fetchSettings,
    recordFeatureInteraction,
    refreshClaudeRateLimitsForTarget,
    fetchInactiveClaudeAccountUsage
  } = appStoreActions
  const { runtimeTarget, wslHostDistro } = claudeSwitcherScope(undefined, owner)
  const openAccountSettings = useOpenClaudeAccountSettings(runtimeTarget, false)
  const activeRuntimeEnvironmentId = runtimeTargetEnvironmentId(runtimeTarget)
  const hasActiveRuntimeEnvironment = activeRuntimeEnvironmentId !== null
  const { settings, ownHostName, accountSettings, claudeAccountSyncKey } = useClaudeSwitcherState(
    undefined,
    activeRuntimeEnvironmentId
  )
  const providerAccountHostLabel = hasActiveRuntimeEnvironment
    ? (ownHostName ?? t('auto.components.status.bar.StatusBar.remoteServerLabel', 'Remote server'))
    : undefined
  const windowsTerminalCapabilities = useWindowsTerminalCapabilities(
    navigator.userAgent.includes('Windows') || hasActiveRuntimeEnvironment,
    false,
    getWindowsTerminalCapabilityOwnerKey(activeRuntimeEnvironmentId),
    runtimeTarget
  )
  const { accounts, setAccounts, loadAccounts, mountedRef } = useProviderAccountList(
    'claude',
    runtimeTarget,
    claudeAccountSyncKey,
    EMPTY_CLAUDE_ACCOUNTS,
    !ownerUsage.remoteOwner || wslHostDistro !== null
  )
  const { signingInId, handleSignIn } = useClaudeAccountSignIn(loadAccounts, mountedRef)
  const {
    roster,
    rosterKnown,
    inactiveAccounts: inactiveClaudeAccounts,
    usageTarget
  } = getOwnerAccountRows('claude', ownerUsage, accounts, EMPTY_CLAUDE_ACCOUNTS)
  const claudeTarget = wslHostDistro
    ? { runtime: 'wsl' as const, wslDistro: wslHostDistro }
    : usageTarget
  const accountState = resolveClaudeStatusAccountState(
    accountSettings,
    roster,
    activeRuntimeEnvironmentId
  )

  useEffect(() => {
    if (!hasActiveRuntimeEnvironment) {
      void fetchInactiveClaudeAccountUsage(false)
    }
    void loadAccounts().catch((error) => {
      console.error('Failed to load Claude accounts for sidebar usage:', error)
    })
  }, [fetchInactiveClaudeAccountUsage, hasActiveRuntimeEnvironment, loadAccounts])

  const handleSelectAccount = async (
    accountId: string | null,
    target: CodexStatusRuntimeTarget
  ): Promise<void> => {
    if (isSwitching) {
      return
    }
    const previousActiveAccountId = getClaudeStatusActiveId(accountState, target)
    setIsSwitching(true)
    await runWithFinally(
      async () => {
        try {
          const { runningSessions, ...next } = await selectClaudeProviderAccount(runtimeTarget, {
            accountId,
            runtime: target.runtime,
            wslDistro: target.wslDistro
          })
          recordFeatureInteraction('claude-account-switching')
          if (mountedRef.current) {
            setAccounts(next)
          }
          if (!hasActiveRuntimeEnvironment) {
            await fetchSettings()
          }
          const nextActiveAccountId = getClaudeStatusActiveId(next, target)
          if (runningSessions || previousActiveAccountId !== nextActiveAccountId) {
            handleRunningClaudeSessionsAfterSwitchLazily({
              owner: runtimeTarget,
              target,
              before: { state: accountState, accountId: previousActiveAccountId ?? null },
              after: { state: next, accountId: nextActiveAccountId ?? null },
              ...(runningSessions ? { hostMove: runningSessions } : {})
            })
          }
        } catch (error) {
          console.error('Failed to switch Claude account from sidebar usage:', error)
          toastClaudeSwitchFailure(error, () => {
            if (hasActiveRuntimeEnvironment || !accountId) {
              onClosePopover()
              openAccountSettings()
            } else {
              void handleSignIn(accountId)
            }
          })
        }
      },
      () => {
        if (mountedRef.current) {
          setIsSwitching(false)
        }
      }
    )
  }

  const handleSelectRuntime = async (group: ClaudeStatusSwitchGroup): Promise<void> => {
    const currentKey = getClaudeStatusRuntimeKey(
      normalizeClaudeStatusRuntimeTarget(accountState, toCodexStatusRuntimeTarget(claudeTarget))
    )
    if (hasActiveRuntimeEnvironment || wslHostDistro !== null || group.key === currentKey) {
      return
    }
    try {
      await refreshClaudeRateLimitsForTarget(group.runtimeTarget)
    } catch (error) {
      console.error('Failed to switch Claude usage runtime:', error)
    }
  }

  const selectedRuntimeKey = getClaudeStatusRuntimeKey(
    normalizeClaudeStatusRuntimeTarget(accountState, toCodexStatusRuntimeTarget(claudeTarget))
  )
  const fallbackWslDistro =
    wslHostDistro ??
    getStatusBarPreferredWslDistro(settings, windowsTerminalCapabilities.wslDistros)
  const switchGroups = buildClaudeStatusSwitchGroups(
    accountState,
    toCodexStatusRuntimeTarget(claudeTarget),
    {
      fallbackWslDistro,
      includeFallbackWsl:
        wslHostDistro !== null ||
        (!hasActiveRuntimeEnvironment && shouldIncludeSettingsWslRuntime(settings)),
      hostLabel: providerAccountHostLabel
    }
  )
  const selectedGroup =
    switchGroups.find((group) => group.key === selectedRuntimeKey) ?? switchGroups[0]
  const activeTarget = selectedGroup?.targets.find((target) => target.active)
  const resetSlots = useClaudeResetSlots({
    claude,
    hostEnvironmentId: activeRuntimeEnvironmentId,
    hostSnapshot: hasActiveRuntimeEnvironment ? ownerUsage.accounts : null,
    hostLabel: providerAccountHostLabel,
    menuOpen: true,
    asSubmenu: false,
    standalone: true,
    disabled: false,
    isWsl: wslHostDistro !== null || selectedGroup?.runtimeTarget.runtime === 'wsl',
    needsSignIn: Boolean(activeTarget?.needsSignIn),
    activeAccountLabel: rosterKnown ? activeTarget?.label : undefined,
    resolveHostAccountLabel: (id) =>
      selectedGroup?.targets.find((target) => target.id === id)?.label
  })

  const signInBanner = claudeAccountCardSignIn({
    claude,
    target: activeTarget,
    signingInId,
    disabled: isSwitching,
    onSignIn: (accountId) => {
      if (hasActiveRuntimeEnvironment) {
        onClosePopover()
        openAccountSettings()
      } else {
        void handleSignIn(accountId)
      }
    }
  })

  const rows = (selectedGroup?.targets ?? []).map((target) => ({
    target:
      hasActiveRuntimeEnvironment && target.id === null && target.runtimeTarget.runtime === 'wsl'
        ? { ...target, disabled: true, detail: claudeRemoteWslDefaultUnavailableMessage() }
        : target,
    inactiveUsage: inactiveClaudeAccounts.find((a) => a.accountId === claudeRowUsageId(target)),
    signInId: target.needsSignIn && !hasActiveRuntimeEnvironment ? target.id : null
  }))
  const showAccountList = rosterKnown && rows.length > 1

  return (
    <div className="space-y-2.5">
      {!hasActiveRuntimeEnvironment && wslHostDistro === null && switchGroups.length > 1 ? (
        <div className="-mx-2">
          <AccountRuntimeToggle
            groups={switchGroups}
            value={selectedGroup?.key ?? selectedRuntimeKey}
            onChange={(group) => void handleSelectRuntime(group)}
            ariaLabel={t('auto.components.status.bar.StatusBar.11e2354daf', 'Claude usage runtime')}
          />
        </div>
      ) : null}

      {signInBanner ? <div className="pt-0.5">{signInBanner}</div> : null}

      {resetSlots.panelFooter ? (
        <div className="border-t border-border/50 pt-2">{resetSlots.panelFooter}</div>
      ) : null}

      {showAccountList ? (
        <div className="space-y-1 border-t border-border/50 pt-2">
          <div className="px-1 text-2xs font-medium text-muted-foreground">
            {t('auto.components.status.bar.AccountSwitchList.accounts', 'Accounts')}
          </div>
          <div className="max-h-44 space-y-0.5 overflow-y-auto scrollbar-sleek">
            {rows.map(({ target, inactiveUsage, signInId }) => (
              <SidebarUsageAccountRow
                key={`${selectedGroup?.key}:${target.id ?? 'system'}`}
                label={target.label}
                detail={target.detail ?? target.hint}
                active={target.active}
                paused={
                  owner.wslHostDistro === null &&
                  target.runtimeTarget.runtime === 'host' &&
                  target.id !== null &&
                  ownerUsage.pausedAccounts?.claude?.has(target.id)
                }
                disabled={
                  isSwitching ||
                  signingInId !== null ||
                  target.active ||
                  (signInId === null && target.disabled)
                }
                onSelect={() => {
                  if (target.active) {
                    return
                  }
                  if (signInId) {
                    void handleSignIn(signInId)
                  } else {
                    void handleSelectAccount(target.id, target.runtimeTarget)
                  }
                }}
                action={
                  signInId ? (
                    <InlineUsageSignInAction
                      accountLabel={target.label}
                      isSigningIn={signingInId === signInId}
                      disabled={isSwitching || signingInId !== null}
                      onSignIn={() => void handleSignIn(signInId)}
                    />
                  ) : undefined
                }
              >
                {target.needsSignIn && !target.usableAccountId
                  ? null
                  : renderClaudeRowUsage(
                      target,
                      inactiveUsage,
                      claude,
                      hasActiveRuntimeEnvironment
                    )}
              </SidebarUsageAccountRow>
            ))}
          </div>
        </div>
      ) : null}

      {resetSlots.dialog}
    </div>
  )
}
