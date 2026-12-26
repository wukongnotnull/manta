import type { ProviderRateLimits } from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { DeepSeekResolvedConfig } from './service-types'
import { resolveMuseCycleState, startMuseUsageFetch } from './service-muse-usage-fetch'
import { resolveDeepSeekCycleState, startDeepSeekUsageFetch } from './service-deepseek-usage-fetch'
import { startCopilotUsageFetch, type CopilotUsageHost } from './service-copilot-usage-fetch'
import { startDevinUsageFetch, type DevinUsageHost } from './service-devin-usage-fetch'
import type { SettledProviderResult } from './service-sibling-provider-result'

export type TrailingCycleFetchesInput = {
  signal: AbortSignal
  force?: boolean
  museBeforeFetch: ProviderRateLimits | null
  museEnabled: boolean
  museProviderSignal: AbortSignal
  hasDisabledMuseOverride: boolean
  withMuseFetchingStatus: (prev: ProviderRateLimits | null) => ProviderRateLimits
  onMuseBeforeFetch: (muse: ProviderRateLimits) => void
  isMuseEnabledNow: () => boolean
  getCurrentMuse: () => ProviderRateLimits | null
  deepseekBeforeFetch: ProviderRateLimits | null
  deepseekProviderSignal: AbortSignal
  isDeepseekEnabled: () => boolean
  resolveDeepSeekConfig: () => Promise<DeepSeekResolvedConfig>
  getDeepseekGeneration: () => number
  getLastDeepSeekConfigHash: () => string
  onDeepSeekConfigChanged: (nextHash: string) => void
  withDeepseekFetchingStatus: (prev: ProviderRateLimits | null) => ProviderRateLimits
  onDeepseekBeforeFetch: (deepseek: ProviderRateLimits | null) => void
  getCurrentDeepseek: () => ProviderRateLimits | null
  copilotHost: CopilotUsageHost
  devinHost: DevinUsageHost
  applyStalePolicy: (
    fresh: ProviderRateLimits,
    previous: ProviderRateLimits | null
  ) => ProviderRateLimits
  trackFailureStreak: (provider: 'muse' | 'deepseek', reading: ProviderRateLimits) => void
}

export type TrailingCycleFetchesHandle = {
  abortAndWait: () => Promise<void>
  restoreIfAborted: () => void
  settleAll: (grokResultPromise: Promise<SettledProviderResult>) => Promise<{
    grokSettled: SettledProviderResult
    muse: ProviderRateLimits | null
    deepseek: ProviderRateLimits | null
    copilot: ProviderRateLimits | null
    devin: ProviderRateLimits | null
  }>
}

export function startTrailingCycleFetches(
  input: TrailingCycleFetchesInput
): TrailingCycleFetchesHandle {
  const museCycle = new AbortController()
  const museResultPromise = startMuseUsageFetch({
    signal: AbortSignal.any([input.signal, input.museProviderSignal, museCycle.signal]),
    enabled: input.museEnabled,
    previous: input.museBeforeFetch,
    hasDisabledMuseOverride: input.hasDisabledMuseOverride,
    withFetchingStatus: input.withMuseFetchingStatus,
    onBeforeFetch: input.onMuseBeforeFetch
  })
  const deepseekCycle = new AbortController()
  const deepseekTask = startDeepSeekUsageFetch({
    signal: AbortSignal.any([input.signal, input.deepseekProviderSignal, deepseekCycle.signal]),
    enabled: input.isDeepseekEnabled(),
    rateLimitedUntilMs: !input.force
      ? input.deepseekBeforeFetch?.usageMetadata?.retryAtMs
      : undefined,
    previous: input.deepseekBeforeFetch,
    resolveConfig: input.resolveDeepSeekConfig,
    getGeneration: input.getDeepseekGeneration,
    getLastConfigHash: input.getLastDeepSeekConfigHash,
    onConfigChanged: input.onDeepSeekConfigChanged,
    withFetchingStatus: input.withDeepseekFetchingStatus,
    onBeforeFetch: input.onDeepseekBeforeFetch,
    getCurrent: input.getCurrentDeepseek
  })
  const copilotTask = startCopilotUsageFetch(input.copilotHost, input.signal)
  const devinTask = startDevinUsageFetch(input.devinHost, input.signal, { force: input.force })

  return {
    abortAndWait: async () => {
      museCycle.abort()
      deepseekCycle.abort()
      copilotTask.abort()
      devinTask.abort()
      await Promise.all([
        museResultPromise,
        deepseekTask.promise,
        copilotTask.promise,
        devinTask.promise
      ])
      deepseekTask.restoreIfAborted()
    },
    restoreIfAborted: () => deepseekTask.restoreIfAborted(),
    settleAll: async (grokResultPromise) => {
      const [grokSettled, museSettled, deepseekFetch, copilotSettled, devinSettled] =
        await Promise.all([
          grokResultPromise,
          museResultPromise,
          deepseekTask.promise,
          copilotTask.promise,
          devinTask.promise
        ])
      const muse = resolveMuseCycleState({
        museEnabledAtStart: input.museEnabled,
        museEnabledNow: input.isMuseEnabledNow(),
        aborted: input.museProviderSignal.aborted,
        settled: museSettled,
        beforeFetch: input.museBeforeFetch,
        current: input.getCurrentMuse(),
        hasDisabledMuseOverride: input.hasDisabledMuseOverride,
        applyStalePolicy: input.applyStalePolicy,
        onSettled: (reading) => input.trackFailureStreak('muse', reading)
      })
      const deepseek = resolveDeepSeekCycleState({
        enabledNow: input.isDeepseekEnabled(),
        aborted: input.deepseekProviderSignal.aborted,
        currentGeneration: input.getDeepseekGeneration(),
        fetchGeneration: deepseekFetch.generation,
        configChanged: deepseekFetch.configChanged,
        skipped: deepseekFetch.skipped,
        settled: deepseekFetch.settled,
        beforeFetch: input.deepseekBeforeFetch,
        current: input.getCurrentDeepseek(),
        applyStalePolicy: input.applyStalePolicy,
        onSettled: (reading) => input.trackFailureStreak('deepseek', reading)
      })
      return {
        grokSettled,
        muse,
        deepseek,
        copilot: copilotTask.resolve(copilotSettled),
        devin: devinTask.resolve(devinSettled)
      }
    }
  }
}
