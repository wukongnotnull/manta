import { z } from 'zod'
import type { RateLimitWindow } from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { parseUsageNumber } from '../usage-number'

const DAILY_WINDOW_MINUTES = 1440
const WEEKLY_WINDOW_MINUTES = 10_080
const MONTHLY_WINDOW_MINUTES = 43_200

const devinPlanInfoSchema = lazyZodSchema(() =>
  z
    .object({
      planName: z.unknown(),
      teamsTier: z.unknown(),
      hideDailyQuota: z.unknown(),
      hideWeeklyQuota: z.unknown()
    })
    .partial()
)

const devinPlanStatusSchema = lazyZodSchema(() =>
  z
    .object({
      planStart: z.unknown(),
      planEnd: z.unknown(),
      dailyQuotaRemainingPercent: z.unknown(),
      weeklyQuotaRemainingPercent: z.unknown(),
      dailyQuotaResetAtUnix: z.unknown(),
      weeklyQuotaResetAtUnix: z.unknown(),
      acuConsumed: z.unknown(),
      acuLimit: z.unknown(),
      dollarsConsumed: z.unknown(),
      dollarsLimit: z.unknown(),
      planInfo: devinPlanInfoSchema.nullish()
    })
    .partial()
)

const devinUserStatusResponseSchema = lazyZodSchema(() =>
  z
    .object({
      userStatus: z
        .object({
          planStatus: devinPlanStatusSchema.nullish()
        })
        .partial()
        .nullish()
    })
    .partial()
)

export type DevinUsageMapping = {
  session: RateLimitWindow | null
  weekly: RateLimitWindow | null
  monthly: RateLimitWindow | null
  planType: string | null
  hasUsage: boolean
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

function parseDevinTimestampMs(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value > 1e12 ? value : value * 1000
  }
  if (typeof value !== 'string' || !value.trim()) {
    return null
  }
  const trimmed = value.trim()
  if (/^\d+$/.test(trimmed)) {
    return parseDevinTimestampMs(Number(trimmed))
  }
  const parsed = Date.parse(trimmed)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function formatResetDescription(resetsAtMs: number | null): string | null {
  if (resetsAtMs === null) {
    return null
  }
  const date = new Date(resetsAtMs)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function resolveDevinPlanType(planName: unknown, teamsTier: unknown): string | null {
  if (typeof planName === 'string' && planName.trim()) {
    return planName.trim()
  }
  if (typeof teamsTier === 'string' && teamsTier.trim()) {
    const stripped = teamsTier
      .trim()
      .replace(/^TEAMS_TIER_(?:DEVIN_)?/i, '')
      .trim()
      .toLowerCase()
    return stripped && stripped !== 'unspecified' ? stripped : null
  }
  return null
}

function buildRemainingQuotaWindow(
  remainingRaw: unknown,
  resetRaw: unknown,
  windowMinutes: number,
  hidden: boolean
): RateLimitWindow | null {
  if (hidden) {
    return null
  }
  const resetsAt = parseDevinTimestampMs(resetRaw)
  const parsedRemaining = parseUsageNumber(remainingRaw)
  const remaining = parsedRemaining ?? (remainingRaw === undefined && resetsAt !== null ? 0 : null)
  if (remaining === null) {
    return null
  }
  return {
    usedPercent: clampPercent(100 - remaining),
    windowMinutes,
    resetsAt,
    resetDescription: formatResetDescription(resetsAt)
  }
}

function buildPeriodAllowanceWindow(
  consumedRaw: unknown,
  limitRaw: unknown,
  startRaw: unknown,
  endRaw: unknown
): RateLimitWindow | null {
  const consumed = parseUsageNumber(consumedRaw)
  const limit = parseUsageNumber(limitRaw)
  if (consumed === null || limit === null || limit <= 0) {
    return null
  }
  const startMs = parseDevinTimestampMs(startRaw)
  const endMs = parseDevinTimestampMs(endRaw)
  const windowMinutes =
    startMs !== null && endMs !== null && endMs > startMs
      ? Math.max(1, Math.round((endMs - startMs) / 60_000))
      : MONTHLY_WINDOW_MINUTES
  return {
    usedPercent: clampPercent((consumed / limit) * 100),
    windowMinutes,
    resetsAt: endMs,
    resetDescription: formatResetDescription(endMs)
  }
}

export function mapDevinUserStatus(payload: unknown): DevinUsageMapping {
  const parsed = devinUserStatusResponseSchema.safeParse(payload)
  const planStatus = parsed.success ? parsed.data.userStatus?.planStatus : null
  const planInfo = planStatus?.planInfo

  const planType = resolveDevinPlanType(planInfo?.planName, planInfo?.teamsTier)
  const session = buildRemainingQuotaWindow(
    planStatus?.dailyQuotaRemainingPercent,
    planStatus?.dailyQuotaResetAtUnix,
    DAILY_WINDOW_MINUTES,
    planInfo?.hideDailyQuota === true
  )
  const weekly = buildRemainingQuotaWindow(
    planStatus?.weeklyQuotaRemainingPercent,
    planStatus?.weeklyQuotaResetAtUnix,
    WEEKLY_WINDOW_MINUTES,
    planInfo?.hideWeeklyQuota === true
  )
  const monthly =
    session === null && weekly === null
      ? (buildPeriodAllowanceWindow(
          planStatus?.acuConsumed,
          planStatus?.acuLimit,
          planStatus?.planStart,
          planStatus?.planEnd
        ) ??
        buildPeriodAllowanceWindow(
          planStatus?.dollarsConsumed,
          planStatus?.dollarsLimit,
          planStatus?.planStart,
          planStatus?.planEnd
        ))
      : null

  return {
    session,
    weekly,
    monthly,
    planType,
    hasUsage: Boolean(session || weekly || monthly)
  }
}
