import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import { compareSidebarText } from '../../../../../../shared/sidebar-list/sorting/text-order'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'

function comparableNumber(value: number | undefined, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function comparePaneKeysOrdinal(a: string, b: string): number {
  if (a < b) {
    return -1
  }
  if (a > b) {
    return 1
  }
  return 0
}

export function compareWorktreeAgentRows(a: DashboardAgentRow, b: DashboardAgentRow): number {
  return (
    comparableNumber(a.startedAt) - comparableNumber(b.startedAt) ||
    comparableNumber(a.tab.sortOrder) - comparableNumber(b.tab.sortOrder) ||
    comparableNumber(a.tab.createdAt) - comparableNumber(b.tab.createdAt) ||
    comparePaneKeysOrdinal(a.paneKey, b.paneKey)
  )
}

export function getWorktreeAgentRowCreatedAt(row: DashboardAgentRow): number {
  return (
    comparableNumber(row.tab.createdAt) ||
    comparableNumber(row.startedAt) ||
    comparableNumber(row.entry.stateStartedAt)
  )
}

export function getWorktreeAgentRowUpdatedAt(row: DashboardAgentRow): number {
  const doneAt = lastEnteredDoneAt(row)
  const finishedAt = doneAt !== null && Number.isFinite(doneAt) ? doneAt : 0
  const isActive = row.state === 'working' || row.state === 'waiting' || row.state === 'blocked'
  if (!isActive) {
    return (
      finishedAt ||
      comparableNumber(row.entry.stateStartedAt) ||
      comparableNumber(row.startedAt) ||
      getWorktreeAgentRowCreatedAt(row)
    )
  }
  const observedAt =
    comparableNumber(row.entry.evidenceObservedAt) || comparableNumber(row.entry.updatedAt)
  const stateStartedAt = comparableNumber(row.entry.stateStartedAt)
  return Math.max(observedAt, stateStartedAt, finishedAt) || getWorktreeAgentRowCreatedAt(row)
}

function getWorktreeAgentRowSortName(row: DashboardAgentRow): string {
  return (
    row.tab.customTitle?.trim() ||
    row.entry.prompt?.trim() ||
    row.tab.defaultTitle?.trim() ||
    row.paneKey
  )
}

export function compareWorktreeAgentRowsForSort(
  a: DashboardAgentRow,
  b: DashboardAgentRow,
  sortBy: WorkspaceSortBy,
  sortDirection: WorkspaceSortDirection = 'desc'
): number {
  const applyDirection = (descCmp: number): number =>
    descCmp === 0 ? 0 : sortDirection === 'asc' ? -descCmp : descCmp
  switch (sortBy) {
    case 'recent': {
      const left = getWorktreeAgentRowUpdatedAt(a)
      const right = getWorktreeAgentRowUpdatedAt(b)
      return (
        applyDirection(left > right ? -1 : left < right ? 1 : 0) || compareWorktreeAgentRows(a, b)
      )
    }
    case 'created': {
      const left = getWorktreeAgentRowCreatedAt(a)
      const right = getWorktreeAgentRowCreatedAt(b)
      return (
        applyDirection(left > right ? -1 : left < right ? 1 : 0) || compareWorktreeAgentRows(a, b)
      )
    }
    case 'name': {
      const left = getWorktreeAgentRowSortName(a)
      const right = getWorktreeAgentRowSortName(b)
      return (
        (sortDirection === 'asc'
          ? compareSidebarText(left, right)
          : compareSidebarText(right, left)) || compareWorktreeAgentRows(a, b)
      )
    }
    case 'smart':
    case 'repo':
    case 'manual':
      return compareWorktreeAgentRows(a, b)
  }
}
