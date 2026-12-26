import type { ProviderRateLimits } from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { NetworkProxySettings } from '../../../shared/network/network-proxy'
import { providerDisabledUsageSnapshot } from './disabled-usage-snapshot'
import { hasKnownProvenanceChange } from './service-result-policy'
import {
  settleSiblingProviderFetch,
  settleSiblingProviderResult,
  type SettledProviderResult
} from './service-sibling-provider-result'

export type DevinUsageHost = {
  isEnabled: () => boolean
  providerSignal: () => AbortSignal
  getCurrent: () => ProviderRateLimits | null
  setCurrent: (devin: ProviderRateLimits | null) => void
  getConfigured: () => boolean
  setConfigured: (configured: boolean) => void
  getNetworkProxySettings: () => NetworkProxySettings | undefined
  withFetchingStatus: (previous: ProviderRateLimits | null) => ProviderRateLimits
  applyStalePolicy: (
    fresh: ProviderRateLimits,
    previous: ProviderRateLimits | null
  ) => ProviderRateLimits
  trackFailureStreak: (reading: ProviderRateLimits) => void
}

export type DevinUsageFetchTask = {
  promise: Promise<SettledProviderResult>
  abort: () => void
  resolve: (settled: SettledProviderResult) => ProviderRateLimits | null
}

export function startDevinUsageFetch(
  host: DevinUsageHost,
  signal: AbortSignal,
  options?: { force?: boolean }
): DevinUsageFetchTask {
  const enabledAtStart = host.isEnabled()
  const providerSignal = host.providerSignal()
  const previous = host.getCurrent()
  const retryAtMs = !options?.force ? previous?.usageMetadata?.retryAtMs : undefined
  const retryAfterActive =
    typeof retryAtMs === 'number' && Number.isFinite(retryAtMs) && Date.now() < retryAtMs
  const cycle = new AbortController()
  const fetchSignal = AbortSignal.any([signal, providerSignal, cycle.signal])

  if (!enabledAtStart) {
    const disabled = providerDisabledUsageSnapshot('devin')
    if (disabled !== previous) {
      host.setCurrent(disabled)
    }
    return {
      promise: settleSiblingProviderFetch(Promise.resolve(disabled)),
      abort: () => cycle.abort(),
      resolve: () => (host.isEnabled() ? host.getCurrent() : providerDisabledUsageSnapshot('devin'))
    }
  }

  if (retryAfterActive && previous) {
    return {
      promise: settleSiblingProviderFetch(Promise.resolve(previous)),
      abort: () => cycle.abort(),
      resolve: () => (host.isEnabled() ? host.getCurrent() : providerDisabledUsageSnapshot('devin'))
    }
  }

  const beforeFetch = host.withFetchingStatus(previous)
  if (beforeFetch !== previous) {
    host.setCurrent(beforeFetch)
  }

  const promise = settleSiblingProviderFetch(
    import('../providers/devin/devin-fetcher').then(async ({ fetchDevinRateLimits }) => {
      if (fetchSignal.aborted) {
        return providerDisabledUsageSnapshot('devin')
      }
      const result = await fetchDevinRateLimits({
        signal: fetchSignal,
        networkProxySettings: host.getNetworkProxySettings()
      })
      if (!fetchSignal.aborted) {
        host.setConfigured(result.configured)
      }
      return result.rateLimits
    })
  )

  return {
    promise,
    abort: () => cycle.abort(),
    resolve: (settled) => {
      const enabledNow = host.isEnabled()
      const shouldApply = enabledAtStart && enabledNow && !providerSignal.aborted
      const devin = settleSiblingProviderResult('devin', settled)
      if (shouldApply) {
        host.trackFailureStreak(devin)
      }
      if (!enabledNow) {
        return providerDisabledUsageSnapshot('devin')
      }
      if (!shouldApply) {
        return host.getCurrent()
      }
      return hasKnownProvenanceChange(previous, devin)
        ? devin
        : host.applyStalePolicy(devin, previous)
    }
  }
}

export async function runDevinOnlyUsageCycle(
  host: DevinUsageHost,
  signal: AbortSignal,
  options?: { force?: boolean }
): Promise<void> {
  if (signal.aborted || (!options?.force && !host.isEnabled())) {
    return
  }
  const providerSignal = host.providerSignal()
  const devinSignal = options?.force ? signal : AbortSignal.any([signal, providerSignal])
  const isCancelled = (): boolean =>
    signal.aborted || (!options?.force && (providerSignal.aborted || !host.isEnabled()))
  const { fetchDevinRateLimits } = await import('../providers/devin/devin-fetcher')
  if (isCancelled()) {
    return
  }
  const previous = host.getCurrent()
  host.setCurrent(host.withFetchingStatus(previous))
  const result = await fetchDevinRateLimits({
    signal: devinSignal,
    networkProxySettings: host.getNetworkProxySettings()
  }).catch((err) => ({
    configured: host.getConfigured(),
    rateLimits: {
      provider: 'devin' as const,
      session: null,
      weekly: null,
      updatedAt: Date.now(),
      error: err instanceof Error ? err.message : 'Unknown error',
      status: 'error' as const
    }
  }))
  if (isCancelled()) {
    return
  }
  host.setConfigured(result.configured)
  host.trackFailureStreak(result.rateLimits)
  host.setCurrent(
    hasKnownProvenanceChange(previous, result.rateLimits)
      ? result.rateLimits
      : host.applyStalePolicy(result.rateLimits, previous)
  )
}
