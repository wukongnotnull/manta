import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { runWithFinally } from '@/lib/run-with-finally'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { isTuiAgentEnabled } from '../../../../../shared/agent-launch/catalog/tui-agent-selection'
import { normalizeUsagePercentageDisplay } from '../../../../../shared/agent-usage/display/usage-percentage-display'
import { normalizeStatusBarUsageMode } from '../../../../../shared/status-bar/status-bar-usage-mode'
import {
  isAntigravityStatusBarItemAvailable,
  isStatusBarItemAvailable,
  isZcodeStatusBarItemAvailable
} from '../../status-bar/composition/status-bar-agent-gating'
import {
  buildStatusBarUsageSettings,
  getVisibleUsageProvider,
  isAnyUsageProviderFetching
} from '../../status-bar/composition/status-bar-provider-visibility'
import { getUsageProviderAccountsSectionId } from '../../status-bar/usage/usage-provider-settings-target'
import {
  getUsageOwnerHostScope,
  useOwnerUsageRateLimits
} from '../../status-bar/usage/use-owner-usage-rate-limits'
import { useProviderUsageRefresh } from '../../status-bar/usage/UsageRefreshButton'
import { useUsageMachine } from '../../status-bar/usage/use-usage-host-options'
import { sortUsageRosterProviders } from '../../status-bar/usage/usage-headline-sections'
import { getWorstUsageHealthTone, hasStaleSidebarUsage } from './sidebar-usage-health'

export function useSidebarAgentUsage(popoverOpen: boolean) {
  const localRateLimits = useAppStoreKey('rateLimits')
  const usageMachine = useUsageMachine(popoverOpen)
  const ownerUsage = useOwnerUsageRateLimits(localRateLimits, usageMachine.pickedHostId, {
    usageSurfaceActive: true
  })
  const { rateLimits, remoteOwner, refreshRemote } = ownerUsage
  const remoteOwned = remoteOwner !== null
  const settings = useAppStoreKey('settings')
  const statusBarItems = useAppStoreKey('statusBarItems')
  const localDetectedAgentIds = useAppStoreKey('detectedAgentIds')
  const detectedAgentIds = remoteOwned ? null : localDetectedAgentIds
  const usagePercentageDisplay = normalizeUsagePercentageDisplay(
    useAppStoreKey('usagePercentageDisplay')
  )
  const statusBarUsageMode = normalizeStatusBarUsageMode(useAppStoreKey('statusBarUsageMode'))

  const {
    ensureDetectedAgents,
    refreshRateLimits,
    refreshProviderUsage,
    refreshDetectedAgents,
    openSettingsTarget,
    openSettingsPage,
    recordFeatureInteraction
  } = appStoreActions

  const mountedRef = useRef(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.api?.preflight?.detectAgents === 'function'
    ) {
      void ensureDetectedAgents()
    }
  }, [ensureDetectedAgents])

  const hostScope = getUsageOwnerHostScope(remoteOwner)
  const { handleRefreshProvider, isProviderRefreshing: isProviderRefreshInFlight } =
    useProviderUsageRefresh({
      canRefresh: hostScope !== null,
      isAllRefreshing: isRefreshing,
      refreshRemote,
      refreshLocal: refreshProviderUsage
    })

  const usageSettings = useMemo(
    () =>
      buildStatusBarUsageSettings({
        rateLimits,
        settings,
        remoteOwned,
        isWslOwner: remoteOwner?.wslDistro !== undefined,
        detectedAgentIds
      }),
    [rateLimits, settings, remoteOwned, remoteOwner?.wslDistro, detectedAgentIds]
  )

  const { rosterProviders, showClaude, showCodex } = useMemo(() => {
    const visibleClaude = getVisibleUsageProvider('claude', rateLimits.claude, usageSettings)
    const visibleCodex = getVisibleUsageProvider('codex', rateLimits.codex, usageSettings)
    const visibleGemini = getVisibleUsageProvider('gemini', rateLimits.gemini, usageSettings)
    const visibleKimi = getVisibleUsageProvider('kimi', rateLimits.kimi, usageSettings)
    const visibleAntigravity = getVisibleUsageProvider(
      'antigravity',
      rateLimits.antigravity,
      usageSettings
    )
    const visibleMiniMax = getVisibleUsageProvider('minimax', rateLimits.minimax, usageSettings)
    const visibleGrok = getVisibleUsageProvider('grok', rateLimits.grok, usageSettings)
    const visibleCursor = getVisibleUsageProvider('cursor', rateLimits.cursor, usageSettings)
    const visibleCopilot = getVisibleUsageProvider('copilot', rateLimits.copilot, usageSettings)
    const visibleZcode = getVisibleUsageProvider('zcode', rateLimits.zcode, usageSettings)
    const visibleMuse = getVisibleUsageProvider('muse', rateLimits.muse, usageSettings)
    const visibleDeepSeek = getVisibleUsageProvider('deepseek', rateLimits.deepseek, usageSettings)
    const visibleDevin = getVisibleUsageProvider('devin', rateLimits.devin, usageSettings)
    const visibleOpencodeGo = getVisibleUsageProvider(
      'opencode-go',
      rateLimits.opencodeGo,
      usageSettings
    )

    const showCliProvider = (
      id: 'claude' | 'codex' | 'gemini' | 'kimi' | 'grok' | 'muse',
      visible: ProviderRateLimits | null
    ): boolean =>
      visible !== null &&
      statusBarItems.includes(id) &&
      isStatusBarItemAvailable(id, detectedAgentIds)

    const claudeShown = showCliProvider('claude', visibleClaude)
    const codexShown = showCliProvider('codex', visibleCodex)
    const geminiShown = showCliProvider('gemini', visibleGemini)
    const kimiShown = showCliProvider('kimi', visibleKimi)
    const antigravityShown =
      visibleAntigravity !== null &&
      statusBarItems.includes('antigravity') &&
      isAntigravityStatusBarItemAvailable(
        detectedAgentIds,
        visibleAntigravity,
        rateLimits.antigravityTarget,
        usageSettings.antigravityConfigured
      )
    const miniMaxShown = visibleMiniMax !== null && statusBarItems.includes('minimax')
    const grokShown = showCliProvider('grok', visibleGrok)
    const cursorShown = visibleCursor !== null && statusBarItems.includes('cursor')
    const copilotShown = visibleCopilot !== null && statusBarItems.includes('copilot')
    const zcodeShown =
      visibleZcode !== null &&
      statusBarItems.includes('zcode') &&
      isZcodeStatusBarItemAvailable(detectedAgentIds, rateLimits.zcodePlanApiKeyConfigured)
    const museShown = showCliProvider('muse', visibleMuse)
    const deepSeekShown = visibleDeepSeek !== null && statusBarItems.includes('deepseek')
    const devinShown =
      visibleDevin !== null &&
      statusBarItems.includes('devin') &&
      (remoteOwned || isTuiAgentEnabled('devin', settings?.disabledTuiAgents))
    const opencodeGoShown = visibleOpencodeGo !== null && statusBarItems.includes('opencode-go')

    const providers = sortUsageRosterProviders(
      [
        claudeShown ? visibleClaude : null,
        codexShown ? visibleCodex : null,
        geminiShown ? visibleGemini : null,
        antigravityShown ? visibleAntigravity : null,
        opencodeGoShown ? visibleOpencodeGo : null,
        kimiShown ? visibleKimi : null,
        miniMaxShown ? visibleMiniMax : null,
        grokShown ? visibleGrok : null,
        cursorShown ? visibleCursor : null,
        copilotShown ? visibleCopilot : null,
        zcodeShown ? visibleZcode : null,
        museShown ? visibleMuse : null,
        deepSeekShown ? visibleDeepSeek : null,
        devinShown ? visibleDevin : null
      ].filter((p): p is ProviderRateLimits => p !== null)
    )
    return { rosterProviders: providers, showClaude: claudeShown, showCodex: codexShown }
  }, [
    rateLimits,
    usageSettings,
    statusBarItems,
    detectedAgentIds,
    remoteOwned,
    settings?.disabledTuiAgents
  ])

  const worstHealthTone = useMemo(() => getWorstUsageHealthTone(rosterProviders), [rosterProviders])
  const anyFetching = isAnyUsageProviderFetching(rateLimits)
  const actionsAvailable =
    remoteOwner === null ||
    remoteOwner.environmentId !== null ||
    remoteOwner.wslDistro !== undefined

  const isProviderRefreshing = useCallback(
    (provider: ProviderRateLimits['provider']): boolean =>
      isProviderRefreshInFlight(
        provider,
        rosterProviders.find((entry) => entry.provider === provider)?.status
      ),
    [isProviderRefreshInFlight, rosterProviders]
  )

  const handleRefresh = useCallback(async (): Promise<void> => {
    if (isRefreshing || !hostScope) {
      return
    }
    const displayedAccounts = (['claude', 'codex'] as const).filter((provider) =>
      provider === 'claude' ? showClaude : showCodex
    )
    setIsRefreshing(true)
    await runWithFinally(
      () =>
        Promise.all([
          (refreshRemote ?? refreshRateLimits)(displayedAccounts),
          refreshDetectedAgents(undefined, { wakeWslDistro: true, userInitiated: true })
        ]),
      () => {
        if (mountedRef.current) {
          setIsRefreshing(false)
        }
      }
    )
  }, [
    isRefreshing,
    hostScope,
    showClaude,
    showCodex,
    refreshRemote,
    refreshRateLimits,
    refreshDetectedAgents
  ])

  const staleRefreshRequestedRef = useRef(false)
  useEffect(() => {
    if (!popoverOpen) {
      staleRefreshRequestedRef.current = false
      return
    }
    if (staleRefreshRequestedRef.current || isRefreshing || anyFetching || !hostScope) {
      return
    }
    if (rosterProviders.length > 0 && hasStaleSidebarUsage(rosterProviders, Date.now())) {
      staleRefreshRequestedRef.current = true
      void handleRefresh()
    }
  }, [popoverOpen, isRefreshing, anyFetching, hostScope, rosterProviders, handleRefresh])

  const handleOpenStats = useCallback(
    (onClose?: () => void): void => {
      if (!hostScope) {
        return
      }
      onClose?.()
      openSettingsTarget({ pane: 'stats', repoId: null, hostScope })
      openSettingsPage()
    },
    [hostScope, openSettingsTarget, openSettingsPage]
  )

  const handleOpenProviderAccounts = useCallback(
    (provider: ProviderRateLimits['provider'] | null, onClose?: () => void): void => {
      if (!hostScope) {
        return
      }
      const sectionId = provider ? getUsageProviderAccountsSectionId(provider) : null
      if (provider && !sectionId && !remoteOwner) {
        return
      }
      onClose?.()
      openSettingsTarget({
        pane: 'accounts',
        repoId: null,
        hostScope,
        ...(sectionId ? { sectionId } : {})
      })
      openSettingsPage()
    },
    [hostScope, remoteOwner, openSettingsTarget, openSettingsPage]
  )

  const canSignInFromUsageRow = useCallback(
    (provider: ProviderRateLimits['provider']): boolean =>
      hostScope !== null &&
      getUsageProviderAccountsSectionId(provider) !== null &&
      !(
        provider === 'claude' &&
        !remoteOwned &&
        (settings?.claudeManagedAccounts?.length ?? 0) > 0
      ),
    [hostScope, remoteOwned, settings?.claudeManagedAccounts?.length]
  )

  const recordUsageOpen = useCallback((): void => {
    recordFeatureInteraction('usage-tracking')
  }, [recordFeatureInteraction])

  return {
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
    recordUsageOpen,
    remoteOwner,
    rosterProviders,
    statusBarUsageMode,
    usageMachine,
    usagePercentageDisplay,
    worstHealthTone
  }
}

export type SidebarAgentUsageController = ReturnType<typeof useSidebarAgentUsage>
