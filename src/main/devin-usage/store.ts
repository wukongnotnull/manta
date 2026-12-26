import { join } from 'node:path'
import type {
  DevinUsageBreakdownKind,
  DevinUsageBreakdownRow,
  DevinUsageDailyPoint,
  DevinUsageRange,
  DevinUsageScope,
  DevinUsageSessionRow,
  DevinUsageSnapshot,
  DevinUsageSummary
} from '../../shared/agent-usage/analytics/devin-usage-types'
import type { UsageStoreHost } from '../usage/usage-store-host'
import type { DevinUsageDailyAggregate, DevinUsagePersistedState, DevinUsageSession } from './types'
import { getDefaultState, normalizePersistedState } from './persisted-state-normalization'
import type { UsageTodayTotals } from '../usage/provider-lifecycle/usage-provider-store-contract'
import { formatLocalDay } from '../usage/reporting/range-query/usage-calendar-range'
import { dailyRowsFrom } from '../usage/reporting/range-query/usage-scope-filters'
import {
  filterDailyAggregatesByScopeAndRange,
  filterSessionsByScopeAndRange
} from './scope-range-filter'
import {
  buildDevinUsageBreakdownRows,
  buildDevinUsageDailyPoints,
  buildDevinUsageRecentSessions,
  buildDevinUsageSummary
} from './snapshot-rollups'
import { UsageProviderStoreLifecycle } from '../usage/provider-lifecycle/usage-provider-store-lifecycle'
import {
  scanDevinUsageDatabasesViaWorker,
  splitUsageCacheFileViaWorker
} from '../usage/scan-worker/usage-scan-worker-spawn'

export class DevinUsageStore extends UsageProviderStoreLifecycle<
  'processedDatabases',
  DevinUsagePersistedState,
  'hasAnyDevinData'
> {
  constructor(host: UsageStoreHost) {
    super(host, {
      logTag: '[devin-usage]',
      resolveCacheFile: () => join(host.userDataPath, 'orca-devin-usage.json'),
      createDefaultState: getDefaultState,
      normalizeState: normalizePersistedState,
      sourceKey: 'processedDatabases',
      dataPresenceKey: 'hasAnyDevinData',
      scan: async (worktrees, sourceCache) => {
        const accountDataDirs = await host.devinAccountDataDirs()
        host.signal.throwIfAborted()
        return scanDevinUsageDatabasesViaWorker(worktrees, sourceCache, accountDataDirs)
      },
      splitCacheFile: splitUsageCacheFileViaWorker
    })
  }

  getSnapshot(
    scope: DevinUsageScope,
    range: DevinUsageRange,
    recentSessionLimit = 10
  ): DevinUsageSnapshot {
    return {
      scanState: this.getScanState(),
      summary: this.buildSummary(scope, range),
      daily: this.buildDaily(scope, range),
      modelBreakdown: this.buildBreakdown(scope, range, 'model'),
      projectBreakdown: this.buildBreakdown(scope, range, 'project'),
      recentSessions: this.buildRecentSessions(scope, range, recentSessionLimit)
    }
  }

  async getSummary(scope: DevinUsageScope, range: DevinUsageRange): Promise<DevinUsageSummary> {
    await this.refresh(false)
    return this.buildSummary(scope, range)
  }

  private buildSummary(scope: DevinUsageScope, range: DevinUsageRange): DevinUsageSummary {
    return buildDevinUsageSummary(
      scope,
      range,
      this.getFilteredDaily(scope, range),
      this.getFilteredSessions(scope, range)
    )
  }

  /** Today's token totals; Devin cost stays null because Manta does not price it. */
  async getTodayTotals(): Promise<UsageTodayTotals | null> {
    await this.refresh(false)
    if (!this.state.scanState.enabled) {
      return null
    }
    const day = formatLocalDay(new Date())
    let tokens = 0
    for (const row of dailyRowsFrom(this.state.dailyAggregates, day)) {
      tokens += row.totalTokens
    }
    return { day, tokens, estimatedCostUsd: null, hasUnpricedModels: false }
  }

  async getDaily(scope: DevinUsageScope, range: DevinUsageRange): Promise<DevinUsageDailyPoint[]> {
    await this.refresh(false)
    return this.buildDaily(scope, range)
  }

  private buildDaily(scope: DevinUsageScope, range: DevinUsageRange): DevinUsageDailyPoint[] {
    return buildDevinUsageDailyPoints(this.getFilteredDaily(scope, range))
  }

  async getBreakdown(
    scope: DevinUsageScope,
    range: DevinUsageRange,
    kind: DevinUsageBreakdownKind
  ): Promise<DevinUsageBreakdownRow[]> {
    await this.refresh(false)
    return this.buildBreakdown(scope, range, kind)
  }

  private buildBreakdown(
    scope: DevinUsageScope,
    range: DevinUsageRange,
    kind: DevinUsageBreakdownKind
  ): DevinUsageBreakdownRow[] {
    return buildDevinUsageBreakdownRows(
      kind,
      this.getFilteredDaily(scope, range),
      this.getFilteredSessions(scope, range)
    )
  }

  async getRecentSessions(
    scope: DevinUsageScope,
    range: DevinUsageRange,
    limit = 10
  ): Promise<DevinUsageSessionRow[]> {
    await this.refresh(false)
    return this.buildRecentSessions(scope, range, limit)
  }

  private buildRecentSessions(
    scope: DevinUsageScope,
    range: DevinUsageRange,
    limit = 10
  ): DevinUsageSessionRow[] {
    return buildDevinUsageRecentSessions(this.getFilteredSessions(scope, range), limit)
  }

  private getFilteredDaily(
    scope: DevinUsageScope,
    range: DevinUsageRange
  ): DevinUsageDailyAggregate[] {
    return filterDailyAggregatesByScopeAndRange(this.state.dailyAggregates, scope, range)
  }

  private getFilteredSessions(scope: DevinUsageScope, range: DevinUsageRange): DevinUsageSession[] {
    return filterSessionsByScopeAndRange(this.state.sessions, scope, range)
  }
}
