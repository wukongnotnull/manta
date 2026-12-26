import { yieldToEventLoop } from '../../shared/concurrency/event-loop-yield'
import Database from '../sqlite/sync-database'
import { createUsageEventAggregation } from '../usage/rollups/usage-event-aggregation'
import {
  createUsageWorktreeResolver,
  type UsageWorktreeResolver
} from '../usage/worktree-attribution/usage-worktree-resolver'
import { getDevinProcessedDatabaseInfo, listDevinDatabases } from './devin-database-discovery'
import { parseDevinUsageRow } from './devin-usage-row-parsing'
import { selectDevinUsageRows } from './devin-usage-row-queries'
import {
  attributeDevinUsageEvent,
  type DevinUsageWorktreeRef
} from './devin-usage-worktree-attribution'
import type {
  DevinUsageAttributedEvent,
  DevinUsageDailyAggregate,
  DevinUsageDimensionTotal,
  DevinUsageMetric,
  DevinUsagePersistedDatabase,
  DevinUsageSession
} from './types'

const YIELD_EVERY_DATABASES = 2

function mergeDimensionTotals(
  target: DevinUsageDimensionTotal[],
  source: readonly DevinUsageDimensionTotal[]
): DevinUsageDimensionTotal[] {
  const merged = [...target]
  for (const dimension of source) {
    const existing = merged.find(
      (entry) => entry.uid === dimension.uid && entry.groupTitle === dimension.groupTitle
    )
    if (existing) {
      existing.value += dimension.value
    } else {
      merged.push({ ...dimension })
    }
  }
  return merged
}

const devinUsageAggregation = createUsageEventAggregation<
  DevinUsageAttributedEvent,
  DevinUsageMetric
>({
  metric: {
    empty: () => ({ estimatedCostUsd: null, cacheWriteInputTokens: 0, dimensionTotals: [] }),
    fromEvent: (event) => ({
      // Manta does not price Devin usage; server-reported cost arrives via dimensions.
      estimatedCostUsd: null,
      cacheWriteInputTokens: event.cacheWriteInputTokens ?? 0,
      dimensionTotals: event.dimensions.map((dimension) => ({ ...dimension }))
    }),
    fold: (target, source) => {
      target.cacheWriteInputTokens =
        (target.cacheWriteInputTokens ?? 0) + (source.cacheWriteInputTokens ?? 0)
      target.dimensionTotals = mergeDimensionTotals(target.dimensionTotals, source.dimensionTotals)
    }
  },
  cloneSessionForMerge: (session) => ({
    ...session,
    dimensionTotals: session.dimensionTotals.map((dimension) => ({ ...dimension })),
    locationBreakdown: session.locationBreakdown.map((location) => ({
      ...location,
      dimensionTotals: location.dimensionTotals.map((dimension) => ({ ...dimension }))
    })),
    modelBreakdown: session.modelBreakdown.map((model) => ({
      ...model,
      dimensionTotals: model.dimensionTotals.map((dimension) => ({ ...dimension }))
    })),
    locationModelBreakdown: session.locationModelBreakdown.map((entry) => ({
      ...entry,
      dimensionTotals: entry.dimensionTotals.map((dimension) => ({ ...dimension }))
    }))
  })
})

const { finalizeSessions, mergeSessions, mergeDailyAggregates, sortDailyAggregates } =
  devinUsageAggregation

export async function parseDevinUsageDatabase(
  dbPath: string,
  resolveWorktree: UsageWorktreeResolver,
  options: { claimSession?: (sessionId: string) => boolean } = {}
): Promise<DevinUsagePersistedDatabase> {
  const processedDatabase = await getDevinProcessedDatabaseInfo(dbPath)
  const db = new Database(dbPath, { readonly: true, fileMustExist: true })
  try {
    db.pragma('query_only = ON')
    const events: DevinUsageAttributedEvent[] = []
    const claimedBySessionId = new Map<string, boolean>()
    let hasDeferredClaims = false
    for (const row of selectDevinUsageRows(db)) {
      const parsed = parseDevinUsageRow(row)
      if (!parsed) {
        continue
      }
      // Sibling stores can share session ids; count each from one owner.
      let owned = claimedBySessionId.get(parsed.sessionId)
      if (owned === undefined) {
        owned = options.claimSession ? options.claimSession(parsed.sessionId) : true
        claimedBySessionId.set(parsed.sessionId, owned)
      }
      if (!owned) {
        hasDeferredClaims = true
        continue
      }
      const attributed = await attributeDevinUsageEvent(parsed, resolveWorktree)
      if (attributed) {
        events.push(attributed)
      }
    }
    return {
      ...processedDatabase,
      ...devinUsageAggregation.aggregate(events),
      ownedSessionIds: [...claimedBySessionId.entries()]
        .filter(([, owned]) => owned)
        .map(([sessionId]) => sessionId),
      hasDeferredClaims
    }
  } finally {
    db.close()
  }
}

export async function scanDevinUsageDatabases(
  worktrees: DevinUsageWorktreeRef[],
  previousProcessedDatabases: DevinUsagePersistedDatabase[],
  onFilesScanned?: (count: number) => void,
  /** Managed account cli dirs, active account first — earlier paths claim shared session ids. */
  accountDataDirs: readonly string[] = []
): Promise<{
  processedDatabases: DevinUsagePersistedDatabase[]
  sessions: DevinUsageSession[]
  dailyAggregates: DevinUsageDailyAggregate[]
}> {
  // listDevinDatabases returns paths already sorted by claim priority.
  const dbPaths = await listDevinDatabases(accountDataDirs)
  const priorityByPath = new Map(dbPaths.map((path, index) => [path, index]))
  const previousByPath = new Map(
    previousProcessedDatabases.map((database) => [database.path, database])
  )
  const resolveWorktree = await createUsageWorktreeResolver(worktrees)

  const currentPaths = new Set(dbPaths)
  // When an owner disappears, only caches with deferred claims can reclaim its sessions.
  const lostOwnerPath = previousProcessedDatabases.some(
    (database) =>
      !currentPaths.has(database.path) &&
      Array.isArray(database.ownedSessionIds) &&
      database.ownedSessionIds.length > 0
  )

  const reusedByPath = new Map<string, DevinUsagePersistedDatabase>()
  const pathsToParse: string[] = []
  for (const dbPath of dbPaths) {
    const databaseInfo = await getDevinProcessedDatabaseInfo(dbPath)
    const previous = previousByPath.get(dbPath)
    const mustReclaimDeferred = lostOwnerPath && previous?.hasDeferredClaims !== false
    const canReuse =
      !mustReclaimDeferred &&
      previous &&
      previous.mtimeMs === databaseInfo.mtimeMs &&
      previous.size === databaseInfo.size &&
      previous.walMtimeMs === databaseInfo.walMtimeMs &&
      previous.walSize === databaseInfo.walSize &&
      Array.isArray(previous.ownedSessionIds) &&
      typeof previous.hasDeferredClaims === 'boolean'
    if (canReuse) {
      reusedByPath.set(dbPath, previous)
    } else {
      pathsToParse.push(dbPath)
    }
  }

  // A higher-priority store reparsing must reclaim sessions a reused cache still owns.
  const demotedReusePaths: string[] = []
  for (const [dbPath, reused] of reusedByPath) {
    if ((reused.ownedSessionIds?.length ?? 0) === 0) {
      continue
    }
    const priority = priorityByPath.get(dbPath) ?? Number.MAX_SAFE_INTEGER
    const higherPriorityParsing = pathsToParse.some(
      (candidate) => (priorityByPath.get(candidate) ?? Number.MAX_SAFE_INTEGER) < priority
    )
    if (higherPriorityParsing) {
      demotedReusePaths.push(dbPath)
    }
  }
  for (const dbPath of demotedReusePaths) {
    reusedByPath.delete(dbPath)
    pathsToParse.push(dbPath)
  }

  const sessionOwnerById = new Map<string, string>()
  for (const dbPath of [...reusedByPath.keys()].sort(
    (a, b) => (priorityByPath.get(a) ?? 0) - (priorityByPath.get(b) ?? 0)
  )) {
    const previous = reusedByPath.get(dbPath)
    for (const sessionId of previous?.ownedSessionIds ?? []) {
      if (!sessionOwnerById.has(sessionId)) {
        sessionOwnerById.set(sessionId, dbPath)
      }
    }
  }

  const parsedByPath = new Map<string, DevinUsagePersistedDatabase>()
  const orderedPathsToParse = [...pathsToParse].sort(
    (a, b) => (priorityByPath.get(a) ?? 0) - (priorityByPath.get(b) ?? 0)
  )
  for (const [index, dbPath] of orderedPathsToParse.entries()) {
    let processed: DevinUsagePersistedDatabase
    try {
      processed = await parseDevinUsageDatabase(dbPath, resolveWorktree, {
        claimSession: (sessionId) => {
          const owner = sessionOwnerById.get(sessionId)
          if (owner !== undefined && owner !== dbPath) {
            return false
          }
          sessionOwnerById.set(sessionId, dbPath)
          return true
        }
      })
    } catch (error) {
      // A single unreadable store must not fail the whole scan.
      console.warn(`[devin-usage] Could not scan ${dbPath}:`, error)
      onFilesScanned?.(1)
      if ((index + 1) % YIELD_EVERY_DATABASES === 0) {
        await yieldToEventLoop()
      }
      continue
    }
    parsedByPath.set(dbPath, processed)

    onFilesScanned?.(1)
    if ((index + 1) % YIELD_EVERY_DATABASES === 0) {
      await yieldToEventLoop()
    }
  }

  const processedDatabases: DevinUsagePersistedDatabase[] = []
  const sessionsById = new Map<string, DevinUsageSession>()
  const dailyByKey = new Map<string, DevinUsageDailyAggregate>()
  for (const dbPath of dbPaths) {
    const processed = reusedByPath.get(dbPath) ?? parsedByPath.get(dbPath)
    if (!processed) {
      continue
    }
    processedDatabases.push(processed)
    mergeSessions(sessionsById, processed.sessions)
    mergeDailyAggregates(dailyByKey, processed.dailyAggregates)
  }

  return {
    processedDatabases,
    sessions: finalizeSessions(sessionsById),
    dailyAggregates: sortDailyAggregates(dailyByKey)
  }
}
