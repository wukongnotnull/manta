import {
  getUsageWindowSections,
  hasUsageData
} from '../../../../../shared/agent-usage/display/usage-provider-windows'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { getUsageHealthTone, type UsageHealthTone } from '../../status-bar/usage/usage-health-tone'

export const SIDEBAR_USAGE_STALE_MS = 120_000

/** Highest warning severity across all visible usage windows; null when every window is healthy. */
export function getWorstUsageHealthTone(
  providers: readonly ProviderRateLimits[]
): Extract<UsageHealthTone, 'warning' | 'urgent'> | null {
  let worst: Extract<UsageHealthTone, 'warning' | 'urgent'> | null = null
  for (const provider of providers) {
    if (!hasUsageData(provider)) {
      continue
    }
    for (const section of getUsageWindowSections(provider)) {
      if (!section.window) {
        continue
      }
      const tone = getUsageHealthTone(section.window.usedPercent)
      if (tone === 'urgent') {
        return 'urgent'
      }
      if (tone === 'warning') {
        worst = 'warning'
      }
    }
  }
  return worst
}

/** True when any visible provider has never been read or has a reading older than `maxAgeMs`. */
export function hasStaleSidebarUsage(
  providers: readonly ProviderRateLimits[],
  now: number,
  maxAgeMs = SIDEBAR_USAGE_STALE_MS
): boolean {
  return providers.some((provider) => {
    if (provider.status === 'fetching') {
      return false
    }
    if (provider.usageMetadata?.ownerNotSetUp) {
      return false
    }
    if (provider.status === 'idle' || provider.updatedAt <= 0) {
      return true
    }
    return now - provider.updatedAt >= maxAgeMs
  })
}
