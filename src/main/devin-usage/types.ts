export type DevinUsageProcessedDatabase = {
  path: string
  mtimeMs: number
  size: number
  /** Null when the -wal is missing or empty; absent on caches written before WAL tracking. */
  walMtimeMs?: number | null
  walSize?: number | null
}

/** Server-reported cumulative usage dimension (e.g. agent messages, credits, ACUs). */
export type DevinUsageDimensionTotal = {
  uid: string
  groupTitle: string
  label: string
  value: number
  prefix: string
  tail: string
}

export type DevinUsageMetric = {
  estimatedCostUsd: number | null
  cacheWriteInputTokens?: number
  dimensionTotals: DevinUsageDimensionTotal[]
}

export type DevinUsageSession = {
  sessionId: string
  firstTimestamp: string
  lastTimestamp: string
  primaryModel: string | null
  hasMixedModels: boolean
  primaryProjectLabel: string
  hasMixedLocations: boolean
  primaryWorktreeId: string | null
  primaryRepoId: string | null
  eventCount: number
  totalInputTokens: number
  totalCachedInputTokens: number
  totalOutputTokens: number
  totalReasoningOutputTokens: number
  totalTokens: number
  locationBreakdown: DevinUsageLocationBreakdown[]
  modelBreakdown: DevinUsageModelBreakdown[]
  locationModelBreakdown: DevinUsageLocationModelBreakdown[]
} & DevinUsageMetric

export type DevinUsageLocationBreakdown = {
  locationKey: string
  projectLabel: string
  repoId: string | null
  worktreeId: string | null
  eventCount: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
} & DevinUsageMetric

export type DevinUsageModelBreakdown = {
  modelKey: string
  modelLabel: string
  eventCount: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
} & DevinUsageMetric

export type DevinUsageLocationModelBreakdown = {
  locationKey: string
  modelKey: string
  modelLabel: string
  repoId: string | null
  worktreeId: string | null
  eventCount: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
} & DevinUsageMetric

export type DevinUsageDailyAggregate = {
  day: string
  model: string | null
  projectKey: string
  projectLabel: string
  repoId: string | null
  worktreeId: string | null
  eventCount: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
} & DevinUsageMetric

export type DevinUsagePersistedDatabase = DevinUsageProcessedDatabase & {
  sessions: DevinUsageSession[]
  dailyAggregates: DevinUsageDailyAggregate[]
  /** Persist ownership so sibling stores cannot double-count sessions across scans. */
  ownedSessionIds: string[]
  /** Only databases with deferred claims need reparse when an owner disappears. */
  hasDeferredClaims: boolean
}

export type DevinUsagePersistedState = {
  schemaVersion: number
  worktreeFingerprint: string | null
  processedDatabases: DevinUsagePersistedDatabase[]
  sessions: DevinUsageSession[]
  dailyAggregates: DevinUsageDailyAggregate[]
  scanState: {
    enabled: boolean
    lastScanStartedAt: number | null
    lastScanCompletedAt: number | null
    lastScanError: string | null
  }
}

export type DevinUsageParsedEvent = {
  sessionId: string
  timestamp: string
  model: string | null
  cwd: string | null
  inputTokens: number
  cachedInputTokens: number
  cacheWriteInputTokens?: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  dimensions: DevinUsageDimensionTotal[]
}

export type DevinUsageAttributedEvent = DevinUsageParsedEvent & {
  day: string
  projectKey: string
  projectLabel: string
  repoId: string | null
  worktreeId: string | null
}
