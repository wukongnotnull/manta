import { describe, expect, it } from 'vitest'
import type {
  ProviderRateLimits,
  RateLimitWindow
} from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { getWorstUsageHealthTone, hasStaleSidebarUsage } from './sidebar-usage-health'

function win(usedPercent: number): RateLimitWindow {
  return { usedPercent, windowMinutes: 300, resetsAt: null, resetDescription: '' }
}

function provider(overrides: Partial<ProviderRateLimits>): ProviderRateLimits {
  return {
    provider: 'claude',
    session: null,
    weekly: null,
    status: 'ok',
    error: null,
    updatedAt: 1_000_000,
    ...overrides
  }
}

describe('getWorstUsageHealthTone', () => {
  it('returns null when all visible windows are below warning threshold', () => {
    expect(
      getWorstUsageHealthTone([
        provider({ session: win(40) }),
        provider({ provider: 'codex', weekly: win(79) })
      ])
    ).toBeNull()
  })

  it('returns warning when highest window is between 80 and 89', () => {
    expect(
      getWorstUsageHealthTone([
        provider({ session: win(25) }),
        provider({ provider: 'codex', session: win(84) })
      ])
    ).toBe('warning')
  })

  it('returns urgent when any window or bucket reaches 90 or above', () => {
    expect(
      getWorstUsageHealthTone([
        provider({ session: win(85) }),
        provider({
          provider: 'antigravity',
          buckets: [{ name: 'Gemini', ...win(92) }]
        })
      ])
    ).toBe('urgent')
  })
})

describe('hasStaleSidebarUsage', () => {
  it('flags idle or outdated providers while ignoring active fetches and placeholders', () => {
    expect(
      hasStaleSidebarUsage(
        [
          provider({ status: 'fetching', updatedAt: 0 }),
          provider({
            provider: 'codex',
            updatedAt: 0,
            usageMetadata: {
              ownerNotSetUp: {
                kind: 'not-configured',
                ownerLabel: 'Remote host',
                signInSavedHereOnly: false
              }
            }
          }),
          provider({ provider: 'kimi', updatedAt: 1_000_000 })
        ],
        1_050_000
      )
    ).toBe(false)

    expect(hasStaleSidebarUsage([provider({ updatedAt: 1_000_000 })], 1_120_000)).toBe(true)

    expect(
      hasStaleSidebarUsage([provider({ status: 'idle', updatedAt: 1_000_000 })], 1_000_500)
    ).toBe(true)
  })
})
