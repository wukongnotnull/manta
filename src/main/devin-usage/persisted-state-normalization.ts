import type { DevinUsagePersistedState } from './types'
import {
  normalizeDailyAggregate,
  normalizeDevinUsagePersistedDatabases,
  normalizeSession
} from './persisted-database-normalization'

// Bump when the persisted projection changes shape; older caches are discarded.
const SCHEMA_VERSION = 1

export function getDefaultState(): DevinUsagePersistedState {
  return {
    schemaVersion: SCHEMA_VERSION,
    worktreeFingerprint: null,
    processedDatabases: [],
    sessions: [],
    dailyAggregates: [],
    scanState: {
      enabled: false,
      lastScanStartedAt: null,
      lastScanCompletedAt: null,
      lastScanError: null
    }
  }
}

export function normalizePersistedState(state: DevinUsagePersistedState): DevinUsagePersistedState {
  if (state.schemaVersion !== SCHEMA_VERSION) {
    const defaults = getDefaultState()
    return {
      ...defaults,
      scanState: { ...defaults.scanState, enabled: state.scanState?.enabled ?? false }
    }
  }
  return {
    ...state,
    processedDatabases: normalizeDevinUsagePersistedDatabases(state.processedDatabases),
    sessions: state.sessions.map(normalizeSession),
    dailyAggregates: state.dailyAggregates.map(normalizeDailyAggregate)
  }
}
