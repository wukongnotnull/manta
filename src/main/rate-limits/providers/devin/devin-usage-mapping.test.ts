import { describe, expect, it } from 'vitest'
import { mapDevinUserStatus } from './devin-usage-mapping'

describe('mapDevinUserStatus', () => {
  it('omits hidden daily quota on Devin Max and converts weekly remaining percent into used percent', () => {
    const mapped = mapDevinUserStatus({
      userStatus: {
        planStatus: {
          planStart: '2026-12-10T10:06:15Z',
          planEnd: '2027-01-10T10:06:15Z',
          dailyQuotaRemainingPercent: 100,
          weeklyQuotaRemainingPercent: 67,
          dailyQuotaResetAtUnix: '1798358400',
          weeklyQuotaResetAtUnix: '1798358400',
          overageBalanceMicros: '-2821725',
          planInfo: {
            teamsTier: 'TEAMS_TIER_DEVIN_MAX',
            planName: 'Max',
            billingStrategy: 'BILLING_STRATEGY_QUOTA',
            hideDailyQuota: true
          }
        }
      }
    })

    expect(mapped.planType).toBe('Max')
    expect(mapped.session).toBeNull()
    expect(mapped.monthly).toBeNull()
    expect(mapped.weekly).toEqual({
      usedPercent: 33,
      windowMinutes: 10_080,
      resetsAt: 1_798_358_400_000,
      resetDescription: expect.any(String)
    })
    expect(mapped.hasUsage).toBe(true)
  })

  it('maps both daily (1440m) and weekly (10080m) windows when visible, clamps bounds, and falls back to teamsTier', () => {
    const mapped = mapDevinUserStatus({
      userStatus: {
        planStatus: {
          dailyQuotaRemainingPercent: -5,
          weeklyQuotaRemainingPercent: 120,
          dailyQuotaResetAtUnix: 1_798_272_000,
          weeklyQuotaResetAtUnix: 1_798_790_400,
          planInfo: {
            teamsTier: 'TEAMS_TIER_DEVIN_TEAM_PRO',
            hideDailyQuota: false,
            hideWeeklyQuota: false
          }
        }
      }
    })

    expect(mapped.planType).toBe('team_pro')
    expect(mapped.session?.usedPercent).toBe(100)
    expect(mapped.session?.windowMinutes).toBe(1440)
    expect(mapped.session?.resetsAt).toBe(1_798_272_000_000)
    expect(mapped.weekly?.usedPercent).toBe(0)
    expect(mapped.weekly?.windowMinutes).toBe(10_080)
    expect(mapped.weekly?.resetsAt).toBe(1_798_790_400_000)
    expect(mapped.hasUsage).toBe(true)
  })

  it('treats an omitted weekly remaining percent with a reset timestamp as exhausted proto3 zero', () => {
    const mapped = mapDevinUserStatus({
      userStatus: {
        planStatus: {
          weeklyQuotaResetAtUnix: '1798358400',
          planInfo: {
            planName: 'Max',
            billingStrategy: 'BILLING_STRATEGY_QUOTA',
            hideDailyQuota: true
          }
        }
      }
    })

    expect(mapped.weekly).toEqual({
      usedPercent: 100,
      windowMinutes: 10_080,
      resetsAt: 1_798_358_400_000,
      resetDescription: expect.any(String)
    })
    expect(mapped.hasUsage).toBe(true)
  })

  it('falls back to ACU billing period usage when quota windows are absent, and never fabricates 0% when limits are missing', () => {
    const acuMapped = mapDevinUserStatus({
      userStatus: {
        planStatus: {
          planStart: '2026-12-01T00:00:00Z',
          planEnd: '2026-12-31T00:00:00Z',
          acuConsumed: '12.5',
          acuLimit: '50',
          planInfo: {
            planName: 'Enterprise',
            hideDailyQuota: true,
            hideWeeklyQuota: true
          }
        }
      }
    })

    expect(acuMapped.planType).toBe('Enterprise')
    expect(acuMapped.session).toBeNull()
    expect(acuMapped.weekly).toBeNull()
    expect(acuMapped.monthly?.usedPercent).toBe(25)
    expect(acuMapped.monthly?.windowMinutes).toBe(43_200)
    expect(acuMapped.monthly?.resetsAt).toBe(Date.parse('2026-12-31T00:00:00Z'))
    expect(acuMapped.hasUsage).toBe(true)

    const emptyMapped = mapDevinUserStatus({
      userStatus: {
        planStatus: {
          acuConsumed: 0,
          acuLimit: 0,
          planInfo: { planName: 'Custom', hideDailyQuota: true, hideWeeklyQuota: true }
        }
      }
    })
    expect(emptyMapped.hasUsage).toBe(false)
    expect(emptyMapped.session).toBeNull()
    expect(emptyMapped.weekly).toBeNull()
    expect(emptyMapped.monthly).toBeNull()
  })
})
