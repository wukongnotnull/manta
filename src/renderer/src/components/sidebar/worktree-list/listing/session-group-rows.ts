import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { agentRowDisplayDotState } from '../../../../../../shared/agent-row-dot-state'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { SidebarHeaderIcon } from '../../../../../../shared/sidebar-list/row-types'
import {
  compareDateGroupKeys,
  getDateGroupKeyForActivity
} from '../../../../../../shared/sidebar-list/sections/date-groups'
import {
  SESSION_STATUS_GROUP_ORDER,
  getSessionStatusGroupId,
  getSessionStatusGroupKey,
  type SessionStatusGroupId
} from '../../../../../../shared/sidebar-list/sections/session-status-groups'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  compareWorktreeAgentRowsForSort,
  getWorktreeAgentRowCreatedAt,
  getWorktreeAgentRowUpdatedAt
} from '../../workspace-card/activity/worktree-agent-row-order'
import { sessionRowStatus } from '../rows/session-row-status'
import type { RenderRow } from './render-row'

const EMPTY_ROWS: RenderRow[] = []

export function getSessionRowDateGroupKey(
  row: DashboardAgentRow,
  worktree?: Pick<Worktree, 'lastActivityAt' | 'createdAt'>
): string {
  const updatedAt = getWorktreeAgentRowUpdatedAt(row)
  const createdAt = getWorktreeAgentRowCreatedAt(row)
  return getDateGroupKeyForActivity(
    updatedAt > 0 ? updatedAt : worktree?.lastActivityAt,
    createdAt > 0 ? createdAt : worktree?.createdAt
  )
}

export function getSessionRowStatusGroupId(row: DashboardAgentRow): SessionStatusGroupId {
  return getSessionStatusGroupId(agentRowDisplayDotState(sessionRowStatus(row)))
}

export function getSessionRowStatusGroupKey(row: DashboardAgentRow): string {
  return getSessionStatusGroupKey(getSessionRowStatusGroupId(row))
}

function buildGroupedSessionRenderRows(args: {
  orderedGroups: readonly (readonly [string, DashboardAgentRow[], SidebarHeaderIcon])[]
  worktreeById: ReadonlyMap<string, Worktree>
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
  rowKeyPrefix: string
}): RenderRow[] {
  const {
    orderedGroups,
    worktreeById,
    repoMap,
    collapsedGroups,
    sortBy,
    sortDirection,
    rowKeyPrefix
  } = args
  const result: RenderRow[] = []
  for (const [groupKey, rawRows, icon] of orderedGroups) {
    const groupRows = rawRows.toSorted((left, right) =>
      compareWorktreeAgentRowsForSort(left, right, sortBy, sortDirection)
    )
    const groupWorktrees: Worktree[] = []
    const seenWorktreeIds = new Set<string>()
    for (const row of groupRows) {
      if (seenWorktreeIds.has(row.tab.worktreeId)) {
        continue
      }
      const worktree = worktreeById.get(row.tab.worktreeId)
      if (worktree) {
        seenWorktreeIds.add(worktree.id)
        groupWorktrees.push(worktree)
      }
    }
    if (groupWorktrees.length === 0) {
      continue
    }
    result.push({
      type: 'header',
      key: groupKey,
      count: groupRows.length,
      icon,
      worktreeIds: groupWorktrees.map((worktree) => worktree.id)
    })
    if (!collapsedGroups.has(groupKey)) {
      const lead = groupWorktrees[0]
      result.push({
        type: 'item',
        rowKey: `${rowKeyPrefix}:${groupKey}`,
        sectionKey: groupKey,
        worktree: lead,
        repo: repoMap.get(lead.repoId),
        depth: 0,
        groupDepth: 0,
        isLastLineageChild: false,
        lineageChildCount: 0,
        projectSessionWorktrees: groupWorktrees,
        projectSessionPaneKeys: groupRows.map((row) => row.paneKey)
      })
    }
  }
  return result
}

export function buildDateSessionRows(args: {
  worktrees: readonly Worktree[]
  sessionRows: readonly DashboardAgentRow[]
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
}): RenderRow[] {
  const { worktrees, sessionRows, repoMap, collapsedGroups, sortBy, sortDirection } = args
  if (sessionRows.length === 0) {
    return EMPTY_ROWS
  }
  const worktreeById = new Map(worktrees.map((worktree) => [worktree.id, worktree]))
  const byDate = new Map<string, DashboardAgentRow[]>()
  for (const row of sessionRows) {
    const worktree = worktreeById.get(row.tab.worktreeId)
    if (!worktree) {
      continue
    }
    const key = getSessionRowDateGroupKey(row, worktree)
    const bucket = byDate.get(key)
    if (bucket) {
      bucket.push(row)
    } else {
      byDate.set(key, [row])
    }
  }
  const orderedGroups = [...byDate.keys()]
    .sort(compareDateGroupKeys)
    .map((dateKey) => [dateKey, byDate.get(dateKey)!, { kind: 'date' } as const] as const)
  return buildGroupedSessionRenderRows({
    orderedGroups,
    worktreeById,
    repoMap,
    collapsedGroups,
    sortBy,
    sortDirection,
    rowKeyPrefix: 'date-sessions'
  })
}

export function buildStatusSessionRows(args: {
  worktrees: readonly Worktree[]
  sessionRows: readonly DashboardAgentRow[]
  repoMap: ReadonlyMap<string, Repo>
  collapsedGroups: ReadonlySet<string>
  sortBy: WorkspaceSortBy
  sortDirection: WorkspaceSortDirection
}): RenderRow[] {
  const { worktrees, sessionRows, repoMap, collapsedGroups, sortBy, sortDirection } = args
  if (sessionRows.length === 0) {
    return EMPTY_ROWS
  }
  const worktreeById = new Map(worktrees.map((worktree) => [worktree.id, worktree]))
  const byStatus = new Map<SessionStatusGroupId, DashboardAgentRow[]>()
  for (const row of sessionRows) {
    if (!worktreeById.has(row.tab.worktreeId)) {
      continue
    }
    const statusId = getSessionRowStatusGroupId(row)
    const bucket = byStatus.get(statusId)
    if (bucket) {
      bucket.push(row)
    } else {
      byStatus.set(statusId, [row])
    }
  }
  const orderedGroups: (readonly [string, DashboardAgentRow[], SidebarHeaderIcon])[] = []
  for (const statusId of SESSION_STATUS_GROUP_ORDER) {
    const bucket = byStatus.get(statusId)
    if (bucket && bucket.length > 0) {
      orderedGroups.push([
        getSessionStatusGroupKey(statusId),
        bucket,
        { kind: 'session-status', status: statusId }
      ])
    }
  }
  return buildGroupedSessionRenderRows({
    orderedGroups,
    worktreeById,
    repoMap,
    collapsedGroups,
    sortBy,
    sortDirection,
    rowKeyPrefix: 'status-sessions'
  })
}
