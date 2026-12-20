import React, { useEffect } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { AccountOwner } from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { isCodexUsageSignInRequired } from '../../../../../shared/agent-accounts/codex/codex-auth-errors'
import { hostSystemDefaultUsageId } from '../../../../../shared/agent-accounts/host-system-default-usage'
import { hasUsageData } from '../../../../../shared/agent-usage/display/usage-provider-windows'
import type { OwnerUsageRateLimits } from '../../status-bar/usage/use-owner-usage-rate-limits'
import { useCodexSwitcherController } from '../../status-bar/accounts/use-codex-switcher-controller'
import { getCodexStatusRuntimeKey } from '../../status-bar/accounts/status-bar-runtime-targets'
import { scopeCodexAuthFailure } from '../../status-bar/accounts/status-bar-codex-accounts'
import {
  CodexResetConfirmation,
  CodexResetCredits
} from '../../status-bar/accounts/CodexResetCredits'
import {
  AccountRuntimeToggle,
  CodexRestartStatusPrompt
} from '../../status-bar/composition/StatusBarAccountControls'
import {
  AccountUsageGauge,
  AccountUsageReading,
  AccountUsageUnavailable
} from '../../status-bar/accounts/AccountUsageGauge'
import {
  InlineUsageSignInAction,
  isUnavailableInactiveUsage
} from '../../status-bar/usage/InlineProviderUsage'
import { canOfferReset } from '../../status-bar/usage/usage-row-actions'
import { SidebarUsageAccountRow } from './SidebarUsageAccountRow'

export function SidebarUsageCodexActions({
  codex,
  ownerUsage,
  owner
}: {
  codex: ProviderRateLimits
  ownerUsage: OwnerUsageRateLimits
  owner: AccountOwner
}): React.JSX.Element {
  const t = useTranslate()
  const {
    activeTarget,
    canRedeemReset,
    confirmedResetAccountId,
    handleConfirmReset,
    handleOpenChange,
    handleResetMenuSelect,
    handleSelectAccount,
    handleSelectRuntime,
    handleSignInAccount,
    hasActiveRuntimeEnvironment,
    inactiveCodexAccounts,
    isRedeemingReset,
    isSwitching,
    providerAccountHostLabel,
    reauthenticatingAccountId,
    resetBlocked,
    resetConfirmOpen,
    resetCreditCount,
    resetCreditExpiry,
    resetFailed,
    rosterKnown,
    selectedGroup,
    selectedRuntimeKey,
    setResetConfirmOpen,
    setSkipFutureResetConfirm,
    skipFutureResetConfirm,
    switchGroups
  } = useCodexSwitcherController(codex, ownerUsage, owner, true)

  useEffect(() => {
    handleOpenChange(true)
    return () => handleOpenChange(false)
  }, [handleOpenChange])

  const isBusy = isSwitching || reauthenticatingAccountId !== null
  const signInRequired = codex.status === 'error' && isCodexUsageSignInRequired(codex)
  const authFailureAccount = codex.usageMetadata?.authFailureAccount
  const authFailureMatchesActive =
    authFailureAccount !== undefined &&
    activeTarget !== undefined &&
    authFailureAccount.accountId === activeTarget.id &&
    getCodexStatusRuntimeKey(authFailureAccount) ===
      getCodexStatusRuntimeKey(activeTarget.runtimeTarget)
  const displayedCodex = scopeCodexAuthFailure(
    codex,
    authFailureMatchesActive ? authFailureAccount.accountId : null
  )
  const activeSignInRequired = signInRequired && displayedCodex === codex
  const canSignInLocally = !hasActiveRuntimeEnvironment && authFailureMatchesActive

  const rows = (selectedGroup?.targets ?? []).map((target) => {
    const usageId = target.id ?? hostSystemDefaultUsageId('codex', target.runtimeTarget)
    const inactiveUsage = usageId
      ? inactiveCodexAccounts.find((a) => a.accountId === usageId)
      : null
    const limits = inactiveUsage?.rateLimits
    const showSignInAction =
      !hasActiveRuntimeEnvironment &&
      target.id !== null &&
      (target.active
        ? activeSignInRequired && canSignInLocally
        : isUnavailableInactiveUsage(limits) ||
          (limits?.status === 'error' && isCodexUsageSignInRequired(limits)))
    return { target, inactiveUsage, showSignInAction, usageId }
  })

  const renderUsage = (
    active: boolean,
    inactiveUsage: (typeof rows)[number]['inactiveUsage'],
    usageId: string | null
  ): React.ReactNode => {
    if (active) {
      return (
        <AccountUsageGauge
          limits={displayedCodex}
          isFetching={displayedCodex.status === 'fetching'}
          detailed
        />
      )
    }
    const limits = inactiveUsage?.rateLimits
    const hasReading = limits && (limits.status !== 'unavailable' || hasUsageData(limits))
    if (inactiveUsage?.isFetching && !hasReading) {
      return <AccountUsageReading />
    }
    if (hasReading) {
      return <AccountUsageGauge limits={limits} isFetching={inactiveUsage.isFetching} detailed />
    }
    return hasActiveRuntimeEnvironment || !usageId ? null : <AccountUsageUnavailable />
  }

  const confirmAccountLabel = providerAccountHostLabel
    ? selectedGroup?.targets.find((target) => target.id === confirmedResetAccountId)?.label
    : rosterKnown
      ? activeTarget?.label
      : undefined
  const showAccountList = rosterKnown && rows.length > 1

  return (
    <div className="space-y-2.5">
      {!hasActiveRuntimeEnvironment && owner.wslHostDistro === null && switchGroups.length > 1 ? (
        <div className="-mx-2">
          <AccountRuntimeToggle
            groups={switchGroups}
            value={selectedRuntimeKey}
            onChange={(group) => void handleSelectRuntime(group)}
            ariaLabel={t('auto.components.status.bar.StatusBar.38b5647724', 'Codex usage runtime')}
          />
        </div>
      ) : null}

      {!signInRequired && displayedCodex.status !== 'fetching' ? (
        <CodexRestartStatusPrompt standalone />
      ) : null}

      {!signInRequired && resetCreditCount !== null && resetCreditCount > 0 ? (
        <div className="border-t border-border/50 pt-2">
          <CodexResetCredits
            unsupportedRuntime={
              owner.wslHostDistro !== null || selectedGroup?.runtimeTarget.runtime === 'wsl'
                ? 'wsl'
                : undefined
            }
            resetCreditCount={resetCreditCount}
            resetCreditExpiry={resetCreditExpiry}
            canRedeemReset={isRedeemingReset || canOfferReset(displayedCodex, { canRedeemReset })}
            isRedeemingReset={isRedeemingReset}
            resetFailed={resetFailed}
            disabled={resetBlocked}
            onReset={handleResetMenuSelect}
          />
        </div>
      ) : null}

      {showAccountList ? (
        <div className="space-y-1 border-t border-border/50 pt-2">
          <div className="px-1 text-2xs font-medium text-muted-foreground">
            {t('auto.components.status.bar.AccountSwitchList.accounts', 'Accounts')}
          </div>
          <div className="max-h-44 space-y-0.5 overflow-y-auto scrollbar-sleek">
            {rows.map(({ target, inactiveUsage, showSignInAction, usageId }) => (
              <SidebarUsageAccountRow
                key={`${selectedGroup?.key}:${target.id ?? 'system'}`}
                label={target.label}
                detail={target.detail}
                active={target.active}
                paused={
                  owner.wslHostDistro === null &&
                  target.runtimeTarget.runtime === 'host' &&
                  target.id !== null &&
                  ownerUsage.pausedAccounts?.codex?.has(target.id)
                }
                disabled={isBusy || (target.active && !showSignInAction)}
                onSelect={() => {
                  if (showSignInAction && target.id !== null) {
                    void handleSignInAccount(target.id, target.runtimeTarget)
                  } else if (!target.active) {
                    void handleSelectAccount(target.id, target.runtimeTarget)
                  }
                }}
                action={
                  showSignInAction && target.id !== null ? (
                    <InlineUsageSignInAction
                      accountLabel={target.label}
                      isSigningIn={reauthenticatingAccountId === target.id}
                      disabled={isBusy}
                      onSignIn={() => void handleSignInAccount(target.id!, target.runtimeTarget)}
                    />
                  ) : undefined
                }
              >
                {renderUsage(target.active, inactiveUsage, usageId)}
              </SidebarUsageAccountRow>
            ))}
          </div>
        </div>
      ) : null}

      <CodexResetConfirmation
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        skipFutureResetConfirm={skipFutureResetConfirm}
        onSkipChange={setSkipFutureResetConfirm}
        isRedeemingReset={isRedeemingReset}
        onConfirm={handleConfirmReset}
        accountLabel={confirmAccountLabel}
        hostLabel={providerAccountHostLabel}
      />
    </div>
  )
}
