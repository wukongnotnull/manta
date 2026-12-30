import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import {
  getWorktreeLineageGroupKey,
  getWorktreeSubgroupKey
} from '../../../../../../shared/sidebar-list/sections/group-keys'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import type { TopLevelView } from '../../../../../../shared/ui-chrome/ui-chrome-types'
import type { WorktreeOccurrencePlan } from '../../../../../../shared/sidebar-list/lineage/worktree-occurrence-plan'
import { getWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { RenderRow } from './render-row'
import { getKnownSidebarWorktreeById } from '../navigation/folder-reveal'
import type { FolderWorkspace } from '../../../../../../shared/folder-workspaces/folder-workspace-types'
import { getFolderWorkspaceHostIdentity } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'

/** Every group key on the path to a worktree: its section chain, worktree subgroup and lineage ancestors. */
export function getActiveWorktreeCollapsePathKeys(args: {
  occurrencePlan: WorktreeOccurrencePlan<Worktree> | undefined
  worktree: Worktree
  groupBy: WorktreeGroupBy
}): string[] {
  const occurrence = args.occurrencePlan?.preferredByIdentity.get(
    getWorktreeHostIdentity(args.worktree)
  )
  if (!occurrence) {
    return []
  }
  const keys: string[] = []
  if (args.groupBy === 'repo') {
    keys.push(getWorktreeSubgroupKey(args.worktree))
  }
  let ancestor = occurrence.parent
  while (ancestor) {
    keys.push(getWorktreeLineageGroupKey(ancestor.row))
    ancestor = ancestor.parent
  }
  let path: typeof occurrence.sectionPath | undefined = occurrence.sectionPath
  while (path) {
    keys.push(path.key)
    path = path.parent
  }
  return [...new Set(keys)]
}

/**
 * Drop rows the collapse of an active worktree's ancestor groups would hide, keeping only the
 * path to the active card and the card itself. Rows render with those groups force-open, so
 * this pass removes the siblings a collapsed group must not show.
 */
export function preserveActiveWorktreeInCollapsedRows(args: {
  rows: readonly RenderRow[]
  /** Collapsed sections on the active worktree's path: their contents are filtered. */
  hiddenKeys: ReadonlySet<string>
  /** Every section on the path, collapsed or not: headers to keep inside hidden spans. */
  pathKeys: ReadonlySet<string>
  activeIdentity: string
}): RenderRow[] {
  const { rows, hiddenKeys, pathKeys, activeIdentity } = args
  if (hiddenKeys.size === 0) {
    return [...rows]
  }
  const out: RenderRow[] = []
  const stack: { depth: number; hidden: boolean }[] = []
  const insideHidden = (): boolean => stack.some((entry) => entry.hidden)
  const headerKeyOf = (row: RenderRow): string | undefined =>
    row.type === 'header' ? (row.collapseKey ?? row.key) : undefined
  for (const row of rows) {
    if (row.type === 'header' || row.type === 'host-header') {
      const depth = row.type === 'header' ? (row.projectGroupDepth ?? 0) : 0
      while (stack.length > 0 && stack.at(-1)!.depth >= depth) {
        stack.pop()
      }
      const key = row.type === 'header' ? row.key : undefined
      const collapseKey = headerKeyOf(row)
      const onPath =
        (key !== undefined && pathKeys.has(key)) ||
        (collapseKey !== undefined && pathKeys.has(collapseKey))
      const hidden =
        (key !== undefined && hiddenKeys.has(key)) ||
        (collapseKey !== undefined && hiddenKeys.has(collapseKey))
      if (!insideHidden() || onPath) {
        out.push(row)
      }
      stack.push({ depth, hidden })
      continue
    }
    if (row.type === 'item') {
      if (!insideHidden()) {
        out.push(row)
        continue
      }
      // Why: one merged project-session row renders every session card in the group, so keeping
      // the row wholesale would defeat the collapse; trim the card stack to the open session.
      if (row.projectSessionWorktrees) {
        const kept = row.projectSessionWorktrees.filter(
          (worktree) => getWorktreeHostIdentity(worktree) === activeIdentity
        )
        if (kept.length > 0) {
          out.push({ ...row, projectSessionWorktrees: kept, preserveFocusedSessionOnly: true })
        }
        continue
      }
      if (getWorktreeHostIdentity(row.worktree) === activeIdentity) {
        out.push({ ...row, preserveFocusedSessionOnly: true })
      }
      continue
    }
    if (row.type === 'folder-workspace') {
      if (
        !insideHidden() ||
        getFolderWorkspaceHostIdentity(row.folderWorkspace) === activeIdentity
      ) {
        out.push(row)
      }
      continue
    }
    if (!insideHidden()) {
      out.push(row)
    }
  }
  return out
}

export type ActiveWorktreeCollapsePreserve = {
  pathKeys: Set<string>
  hiddenKeys: Set<string>
  activeIdentity: string
}

/** The collapsed groups hiding the open workspace, or null when nothing about it is folded away. */
export function computeActiveWorktreeCollapsePreserve(args: {
  activeWorktreeId: string | null | undefined
  worktreeMap: ReadonlyMap<string, Worktree>
  folderWorkspaces: readonly FolderWorkspace[]
  worktrees: readonly Worktree[]
  occurrencePlan: WorktreeOccurrencePlan<Worktree> | undefined
  groupBy: WorktreeGroupBy
  collapsedGroups: ReadonlySet<string>
}): ActiveWorktreeCollapsePreserve | null {
  const {
    activeWorktreeId,
    worktreeMap,
    folderWorkspaces: folderWorkspaceRecords,
    worktrees,
    occurrencePlan,
    groupBy,
    collapsedGroups
  } = args
  if (!activeWorktreeId) {
    return null
  }
  const worktree = getKnownSidebarWorktreeById(
    activeWorktreeId,
    worktreeMap,
    folderWorkspaceRecords,
    worktrees
  )
  if (!worktree) {
    return null
  }
  const pathKeys = getActiveWorktreeCollapsePathKeys({
    occurrencePlan,
    worktree,
    groupBy
  })
  const hiddenKeys = pathKeys.filter((key) => collapsedGroups.has(key))
  if (hiddenKeys.length === 0) {
    return null
  }
  return {
    pathKeys: new Set(pathKeys),
    hiddenKeys: new Set(hiddenKeys),
    activeIdentity: getWorktreeHostIdentity(worktree)
  }
}

const EMPTY_SESSION_ROWS: readonly DashboardAgentRow[] = []

export function hasVisibleRootSessionForPaneKey(
  rows: readonly DashboardAgentRow[],
  focusedPaneKey: string | null
): boolean {
  if (!focusedPaneKey) {
    return false
  }
  return rows.some((row) => (row.lineage?.depth ?? 0) === 0 && row.paneKey === focusedPaneKey)
}

/**
 * Only preserve an active workspace inside collapsed ancestor groups while a session/workspace view
 * is actually in front (and in repo mode, while a root session card is focused to render).
 */
export function resolveCollapsePreserveWorktreeId(args: {
  activeView: TopLevelView
  worktreeId: string | null
  groupBy: WorktreeGroupBy
  hasFocusedProjectSession: boolean
}): string | null {
  if (args.activeView !== 'terminal' || !args.worktreeId) {
    return null
  }
  if (args.groupBy === 'repo' && !args.hasFocusedProjectSession) {
    return null
  }
  return args.worktreeId
}

/** Inside a collapsed-but-preserved group, show only the focused session card and never fall back to all rows. */
export function selectVisibleProjectSessionRows(
  allRows: readonly DashboardAgentRow[],
  preserveFocusedSessionOnly: boolean,
  focusedPaneKey: string | null
): readonly DashboardAgentRow[] {
  if (!preserveFocusedSessionOnly) {
    return allRows
  }
  if (!focusedPaneKey) {
    return EMPTY_SESSION_ROWS
  }
  return allRows.filter((row) => row.paneKey === focusedPaneKey)
}
