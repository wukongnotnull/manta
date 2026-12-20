import React, { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { runWithFinally } from '@/lib/run-with-finally'
import {
  loadAntigravityAccountSwitchSessions,
  readAntigravityRunningSessionsPolicy
} from '@/lib/provider-accounts/antigravity-account-switch-prompt'
import {
  announceAntigravityAccountSwitch,
  announceAntigravityAccountSwitchFailure
} from '@/lib/provider-accounts/antigravity-account-switch-toasts'
import { selectAntigravityAccount } from '@/runtime/provider-accounts/sign-in/runtime-antigravity-accounts-client'
import { useAgyAccountList } from '@/runtime/provider-accounts/sign-in/agy-account-list-store'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import type { AccountOwner } from '@/runtime/provider-accounts/ownership/wsl-host-account-owner'
import { appStoreActions } from '@/store/actions'
import type {
  AntigravityAccountState,
  AntigravityAccountTarget
} from '../../../../../shared/agent-accounts/antigravity/antigravity-account-types'
import { getOptionalEmailAccountPrimaryLabel } from '../../../../../shared/agent-accounts/managed-account-display-names'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { hasUsageData } from '../../../../../shared/agent-usage/display/usage-provider-windows'
import { useOnLaterChange } from '../../settings/accounts/providers/use-on-later-change'
import { InlineUsageSkeleton } from '../../status-bar/usage/InlineProviderUsage'
import {
  formatResetCreditExpiry,
  formatTimeAgo
} from '../../status-bar/usage/provider-usage-labels'
import type { OwnerUsageRateLimits } from '../../status-bar/usage/use-owner-usage-rate-limits'
import { AccountUsageGauge } from '../../status-bar/accounts/AccountUsageGauge'
import {
  AntigravityUnreadUsage,
  antigravityUnreadStatusResolver
} from '../../status-bar/accounts/AntigravityUnreadUsage'
import { CodexResetCredits } from '../../status-bar/accounts/CodexResetCredits'
import { SidebarUsageAccountRow } from './SidebarUsageAccountRow'

const noop = (): void => {}

function isLocalDarwinDesktopHost(owner: AccountOwner, target: AntigravityAccountTarget): boolean {
  return (
    owner.target.kind === 'local' &&
    target.runtime === 'host' &&
    !isWebClientLocation() &&
    typeof window !== 'undefined' &&
    window.api?.platform?.get?.()?.platform === 'darwin'
  )
}

function resolveAntigravityTarget(
  owner: AccountOwner,
  ownerUsage: OwnerUsageRateLimits
): AntigravityAccountTarget {
  if (owner.wslHostDistro !== null) {
    return { runtime: 'wsl', wslDistro: owner.wslHostDistro }
  }
  const usageTarget = ownerUsage.rateLimits.antigravityTarget
  if (usageTarget?.runtime === 'wsl') {
    return { runtime: 'wsl', wslDistro: usageTarget.wslDistro ?? null }
  }
  return { runtime: 'host' }
}

function antigravityDriftNotes(state: AntigravityAccountState | null): {
  launchesUse: string | null
  changed: boolean
} {
  if (!state) {
    return { launchesUse: null, changed: false }
  }
  const unread = state.currentAccount?.unread === true
  const moved =
    !unread && state.selectedAccountId !== null && state.activeAccountId !== state.selectedAccountId
  const launchesUse =
    moved &&
    state.restoresSelectionAtLaunch === true &&
    state.activeAccountId !== null &&
    state.accounts.some((account) => account.id === state.selectedAccountId)
      ? state.selectedAccountId
      : null
  const changed = moved && (!state.currentAccount || state.activeAccountId === null)
  return { launchesUse, changed }
}

export function SidebarUsageAntigravityActions({
  antigravity,
  ownerUsage,
  owner
}: {
  antigravity: ProviderRateLimits
  ownerUsage: OwnerUsageRateLimits
  owner: AccountOwner
}): React.JSX.Element | null {
  const t = useTranslate()
  const [isSwitching, setIsSwitching] = useState(false)
  const runtimeTarget = resolveAntigravityTarget(owner, ownerUsage)
  const targetRuntime = runtimeTarget.runtime
  const darwinUsageMenu = isLocalDarwinDesktopHost(owner, runtimeTarget)
  const fetchInactiveAntigravityAccountUsage = appStoreActions.fetchInactiveAntigravityAccountUsage

  const streamAccounts = antigravity.usageMetadata?.unverifiableOwner
    ? []
    : (ownerUsage.rateLimits.antigravityAccounts ?? [])
  const cachedById = new Map(streamAccounts.map((account) => [account.accountId, account]))
  const streamActiveId = streamAccounts.find((account) => account.active)?.accountId ?? null
  const streamSelectedId = streamAccounts.find((account) => account.selected)?.accountId ?? null
  const liveAccountId = antigravity.usageMetadata?.account?.id ?? null

  const { state, activeAccountId, selectedAccountId, refresh, apply, captureSequence } =
    useAgyAccountList(owner.target, runtimeTarget, {
      follow: true,
      usageMenu: darwinUsageMenu,
      fallback: {
        liveAccountId,
        activeAccountId: streamActiveId,
        selectedAccountId: streamSelectedId
      }
    })

  useEffect(() => {
    if (owner.target.kind === 'local' && targetRuntime === 'host' && !darwinUsageMenu) {
      void fetchInactiveAntigravityAccountUsage()
    }
  }, [darwinUsageMenu, fetchInactiveAntigravityAccountUsage, owner.target.kind, targetRuntime])

  useOnLaterChange(streamActiveId, () => void refresh({ fresh: true, quiet: true }), false)

  const handleSelectAccount = async (accountId: string): Promise<void> => {
    if (isSwitching) {
      return
    }
    setIsSwitching(true)
    await runWithFinally(
      async () => {
        try {
          const previous = state
          const startedAt = captureSequence()
          const sessionsPromise = loadAntigravityAccountSwitchSessions().catch((error: unknown) => {
            console.error('Failed to load Antigravity account switch session handler:', error)
            return null
          })
          const next = await selectAntigravityAccount(
            owner.target,
            runtimeTarget,
            accountId,
            readAntigravityRunningSessionsPolicy()
          )
          apply(next, startedAt)
          const sessions = await sessionsPromise
          if (
            !sessions ||
            sessions.handleRunningAntigravityTerminalsAfterSelect({
              owner: owner.target,
              target: runtimeTarget,
              previous,
              next,
              accountId
            }) !== 'handled'
          ) {
            announceAntigravityAccountSwitch(next, accountId, runtimeTarget.runtime === 'host')
          }
        } catch (cause) {
          console.error('Failed to switch Antigravity account from sidebar usage:', cause)
          announceAntigravityAccountSwitchFailure(cause)
          void refresh({ fresh: true, quiet: true })
        }
      },
      () => {
        setIsSwitching(false)
      }
    )
  }

  const unreadStatusFor = antigravityUnreadStatusResolver(
    antigravity.usageMetadata?.unverifiableOwner
      ? undefined
      : ownerUsage.rateLimits.inactiveAntigravityReads
  )
  const { launchesUse, changed } = antigravityDriftNotes(state)
  const sourceAccounts = state
    ? state.accounts.map((account) => ({
        id: account.id,
        email: account.email,
        displayName: account.displayName
      }))
    : streamAccounts.map((account) => ({
        id: account.accountId,
        email: account.email,
        displayName: account.displayName
      }))

  const savedLabel = t('accounts.antigravity.saved', 'Saved Google account')
  const rows = sourceAccounts.map((account) => {
    const active = activeAccountId === account.id
    const current = active && (selectedAccountId === null || selectedAccountId === account.id)
    const cachedUsage = cachedById.get(account.id)?.rateLimits ?? null
    const label = getOptionalEmailAccountPrimaryLabel(account, savedLabel)
    const namedEmail = account.email && label !== account.email ? account.email : null
    const statusDetail =
      account.id === launchesUse
        ? t('accounts.antigravity.launchesUse', 'New agy launches use this account')
        : launchesUse && active
          ? t('accounts.antigravity.loginNow', "agy's login right now")
          : !active && cachedUsage?.updatedAt
            ? t('accounts.antigravity.lastReadAgo', 'Last read {{time}}', {
                time: formatTimeAgo(cachedUsage.updatedAt, t)
              })
            : null
    return {
      id: account.id,
      label,
      detail: [namedEmail, statusDetail].filter(Boolean).join(' · ') || undefined,
      active,
      current,
      cachedUsage
    }
  })

  const resetCreditCount = antigravity.rateLimitResetCredits?.availableCount ?? 0
  const showAccountList = rows.length > 1
  if (!showAccountList && !changed && resetCreditCount <= 0) {
    return null
  }

  return (
    <div className="space-y-2.5">
      {resetCreditCount > 0 ? (
        <div className="border-t border-border/50 pt-2">
          <CodexResetCredits
            unsupportedRuntime="antigravity"
            resetCreditCount={resetCreditCount}
            resetCreditExpiry={formatResetCreditExpiry(
              antigravity.rateLimitResetCredits?.nextExpiresAt,
              resetCreditCount,
              t
            )}
            canRedeemReset={false}
            isRedeemingReset={false}
            onReset={noop}
          />
        </div>
      ) : null}

      {changed ? (
        <p className="text-2xs text-muted-foreground">
          {t(
            'accounts.antigravity.changed',
            'The native account changed. Select a saved account again before launching agy.'
          )}
        </p>
      ) : null}

      {showAccountList ? (
        <div className="space-y-1 border-t border-border/50 pt-2">
          <div className="px-1 text-2xs font-medium text-muted-foreground">
            {t('auto.components.status.bar.AccountSwitchList.accounts', 'Accounts')}
          </div>
          <div className="max-h-44 space-y-0.5 overflow-y-auto scrollbar-sleek">
            {rows.map((row) => {
              const showsLive = row.active && (liveAccountId === null || liveAccountId === row.id)
              const usageNode =
                showsLive && !(antigravity.usageMetadata?.chatBilledMethod && row.cachedUsage) ? (
                  antigravity.status === 'fetching' && !hasUsageData(antigravity) ? (
                    <InlineUsageSkeleton />
                  ) : (
                    <AccountUsageGauge
                      limits={antigravity}
                      isFetching={antigravity.status === 'fetching'}
                    />
                  )
                ) : row.cachedUsage ? (
                  <AccountUsageGauge limits={row.cachedUsage} isFetching={false} />
                ) : (
                  (() => {
                    const unread = unreadStatusFor(row.id)
                    return unread === null ? null : <AntigravityUnreadUsage status={unread} />
                  })()
                )
              return (
                <SidebarUsageAccountRow
                  key={row.id}
                  label={row.label}
                  detail={row.detail}
                  active={row.active}
                  paused={
                    owner.wslHostDistro === null &&
                    targetRuntime === 'host' &&
                    ownerUsage.pausedAccounts?.antigravity?.has(row.id)
                  }
                  disabled={isSwitching || row.current}
                  onSelect={() => {
                    if (!row.current) {
                      void handleSelectAccount(row.id)
                    }
                  }}
                >
                  {usageNode}
                </SidebarUsageAccountRow>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
