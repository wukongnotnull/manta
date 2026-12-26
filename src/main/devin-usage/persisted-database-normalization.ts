import type {
  DevinUsageDailyAggregate,
  DevinUsageDimensionTotal,
  DevinUsageLocationBreakdown,
  DevinUsageLocationModelBreakdown,
  DevinUsageModelBreakdown,
  DevinUsagePersistedDatabase,
  DevinUsageSession
} from './types'

/** Normalize legacy cache fields without Electron so scan workers can use it. */
export function normalizeDevinUsagePersistedDatabases(
  databases: DevinUsagePersistedDatabase[] | undefined
): DevinUsagePersistedDatabase[] {
  return (databases ?? []).map((database) =>
    // A record missing a projection must be reread, not reused as zero usage; keep its claims so a deleted owner still frees them.
    Array.isArray(database.sessions) && Array.isArray(database.dailyAggregates)
      ? {
          ...database,
          sessions: database.sessions.map(normalizeSession),
          dailyAggregates: database.dailyAggregates.map(normalizeDailyAggregate)
        }
      : { ...database, sessions: [], dailyAggregates: [], mtimeMs: -1, size: -1 }
  )
}

function normalizeDimensionTotals(
  dimensions: DevinUsageDimensionTotal[] | undefined
): DevinUsageDimensionTotal[] {
  return (dimensions ?? []).map((dimension) => ({
    uid: dimension.uid,
    groupTitle: dimension.groupTitle,
    label: dimension.label,
    value: dimension.value,
    prefix: dimension.prefix ?? '',
    tail: dimension.tail ?? ''
  }))
}

function normalizeBreakdown<
  T extends
    | DevinUsageLocationBreakdown
    | DevinUsageModelBreakdown
    | DevinUsageLocationModelBreakdown
>(entry: T): T {
  return {
    ...entry,
    estimatedCostUsd: entry.estimatedCostUsd ?? null,
    dimensionTotals: normalizeDimensionTotals(entry.dimensionTotals)
  }
}

export function normalizeDailyAggregate(entry: DevinUsageDailyAggregate): DevinUsageDailyAggregate {
  return {
    ...entry,
    estimatedCostUsd: entry.estimatedCostUsd ?? null,
    dimensionTotals: normalizeDimensionTotals(entry.dimensionTotals)
  }
}

export function normalizeSession(session: DevinUsageSession): DevinUsageSession {
  return {
    ...session,
    estimatedCostUsd: session.estimatedCostUsd ?? null,
    dimensionTotals: normalizeDimensionTotals(session.dimensionTotals),
    locationBreakdown: (session.locationBreakdown ?? []).map(normalizeBreakdown),
    modelBreakdown: (session.modelBreakdown ?? []).map(normalizeBreakdown),
    locationModelBreakdown: (session.locationModelBreakdown ?? []).map(normalizeBreakdown)
  }
}
