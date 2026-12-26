export type DevinUsageScope = 'orca' | 'all'
export type DevinUsageRange = '7d' | '30d' | '90d' | 'all'
export type DevinUsageBreakdownKind = 'model' | 'project'

/** Server-reported cumulative usage dimension (e.g. agent messages, credits, ACUs). */
export type DevinUsageDimensionTotal = {
  uid: string
  groupTitle: string
  label: string
  value: number
  prefix: string
  tail: string
}

export type DevinUsageScanState = {
  enabled: boolean
  isScanning: boolean
  lastScanStartedAt: number | null
  lastScanCompletedAt: number | null
  lastScanError: string | null
  hasAnyDevinData: boolean
}

export type DevinUsageSummary = {
  scope: DevinUsageScope
  range: DevinUsageRange
  rangeStartDay?: string | null
  sessions: number
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd: number | null
  topModel: string | null
  topProject: string | null
  dimensionTotals: DevinUsageDimensionTotal[]
  hasAnyDevinData: boolean
}

export type DevinUsageDailyPoint = {
  day: string
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
}

export type DevinUsageBreakdownRow = {
  key: string
  label: string
  sessions: number
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd: number | null
}

export type DevinUsageSessionRow = {
  sessionId: string
  lastActiveAt: string
  durationMinutes: number
  projectLabel: string
  model: string | null
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  dimensionTotals: DevinUsageDimensionTotal[]
}

export type DevinUsageSnapshot = {
  scanState: DevinUsageScanState
  summary: DevinUsageSummary
  daily: DevinUsageDailyPoint[]
  modelBreakdown: DevinUsageBreakdownRow[]
  projectBreakdown: DevinUsageBreakdownRow[]
  recentSessions: DevinUsageSessionRow[]
}
