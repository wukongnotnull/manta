import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'

export type WorkspaceSplitColumn = {
  workspaceId: string
  hostId: ExecutionHostId | null
  /** Share of the row; the columns' fractions add up to 1. */
  fraction: number
}

/** Window-level columns that show several workspaces at once. Fewer than two columns means no split. */
export type WorkspaceSplit = {
  columns: readonly WorkspaceSplitColumn[]
  /** The column the active workspace last occupied; another workspace becoming active takes it over. */
  focusedWorkspaceId: string | null
  /** The pane that fills the row while the others are hidden. */
  expandedGroupId: string | null
}

type ColumnTarget = Pick<WorkspaceSplitColumn, 'workspaceId' | 'hostId'>

export const EMPTY_WORKSPACE_SPLIT: WorkspaceSplit = {
  columns: [],
  focusedWorkspaceId: null,
  expandedGroupId: null
}

const NO_COLUMNS: readonly WorkspaceSplitColumn[] = []

function hasColumn(columns: readonly WorkspaceSplitColumn[], workspaceId: string): boolean {
  return columns.some((column) => column.workspaceId === workspaceId)
}

function normalized(columns: readonly WorkspaceSplitColumn[]): WorkspaceSplitColumn[] {
  const total = columns.reduce((sum, column) => sum + column.fraction, 0)
  return columns.map((column) => ({ ...column, fraction: column.fraction / total }))
}

/** The columns to draw now, with a newly active workspace already in the focused column's place. */
export function resolveSplitColumns(
  split: WorkspaceSplit,
  active: ColumnTarget | null
): readonly WorkspaceSplitColumn[] {
  if (!active || split.columns.length < 2) {
    return NO_COLUMNS
  }
  if (hasColumn(split.columns, active.workspaceId)) {
    return split.columns
  }
  return split.columns.map((column) =>
    column.workspaceId === split.focusedWorkspaceId ? { ...column, ...active } : column
  )
}

/** Adds a column right of the active workspace's; a workspace already shown keeps its place. */
export function addSplitColumn(
  split: WorkspaceSplit,
  active: ColumnTarget,
  target: ColumnTarget,
  /** Panes already side by side, so the new one gets an equal share. */
  panesAcross = 1
): WorkspaceSplit {
  const resolved = resolveSplitColumns(split, active)
  const base = resolved.length > 0 ? resolved : [{ ...active, fraction: 1 }]
  if (hasColumn(base, target.workspaceId)) {
    return split
  }
  const index = base.findIndex((column) => column.workspaceId === active.workspaceId) + 1
  const columns = normalized([
    ...base.slice(0, index),
    { ...target, fraction: 1 / Math.max(panesAcross, base.length) },
    ...base.slice(index)
  ])
  return { columns, focusedWorkspaceId: active.workspaceId, expandedGroupId: null }
}

export function removeSplitColumn(split: WorkspaceSplit, workspaceId: string): WorkspaceSplit {
  if (!hasColumn(split.columns, workspaceId)) {
    return split
  }
  const columns = split.columns.filter((column) => column.workspaceId !== workspaceId)
  return columns.length < 2
    ? EMPTY_WORKSPACE_SPLIT
    : { ...split, columns: normalized(columns), expandedGroupId: null }
}

/** The column to focus once `workspaceId` leaves: its right neighbor, else its left one. */
export function neighborSplitColumn(
  split: WorkspaceSplit,
  workspaceId: string
): WorkspaceSplitColumn | null {
  const index = split.columns.findIndex((column) => column.workspaceId === workspaceId)
  return index === -1 ? null : (split.columns[index + 1] ?? split.columns[index - 1] ?? null)
}

/** Gives a column the room of `panes` side-by-side panes where it had `previousPanes`. */
export function resizeSplitColumnForPanes(
  split: WorkspaceSplit,
  workspaceId: string,
  previousPanes: number,
  panes: number
): WorkspaceSplit {
  if (previousPanes === panes || !hasColumn(split.columns, workspaceId)) {
    return split
  }
  const columns = split.columns.map((column) =>
    column.workspaceId === workspaceId
      ? { ...column, fraction: (column.fraction * panes) / previousPanes }
      : column
  )
  return { ...split, columns: normalized(columns) }
}

/** Moves the seam after `leftIndex` by `delta` of the row, keeping each side at least its minimum share. */
export function moveSplitSeam(
  split: WorkspaceSplit,
  leftIndex: number,
  delta: number,
  minLeft: number,
  minRight: number
): WorkspaceSplit {
  const left = split.columns[leftIndex]
  const right = split.columns[leftIndex + 1]
  if (!left || !right) {
    return split
  }
  const low = Math.min(0, minLeft - left.fraction)
  const high = Math.max(0, right.fraction - minRight)
  const moved = Math.max(low, Math.min(delta, high))
  if (moved === 0) {
    return split
  }
  return {
    ...split,
    columns: split.columns.map((column) =>
      column === left
        ? { ...column, fraction: column.fraction + moved }
        : column === right
          ? { ...column, fraction: column.fraction - moved }
          : column
    )
  }
}

/** Shares the row evenly between panes; `paneCounts` holds each column's side-by-side panes. */
export function equalizeSplitColumns(
  split: WorkspaceSplit,
  paneCounts: readonly number[]
): WorkspaceSplit {
  return {
    ...split,
    columns: normalized(
      split.columns.map((column, index) => ({ ...column, fraction: paneCounts[index] ?? 1 }))
    )
  }
}

/** Commits the active workspace into its column and drops columns whose workspace is gone. */
export function syncSplit(
  split: WorkspaceSplit,
  active: ColumnTarget | null,
  isLive: (workspaceId: string) => boolean
): WorkspaceSplit {
  if (split.columns.length === 0) {
    return split
  }
  const resolved = active ? resolveSplitColumns(split, active) : split.columns
  const live = resolved.filter((column) => isLive(column.workspaceId))
  if (live.length < 2) {
    return EMPTY_WORKSPACE_SPLIT
  }
  const focusedWorkspaceId = active?.workspaceId ?? split.focusedWorkspaceId
  if (live.length === split.columns.length && resolved === split.columns) {
    return focusedWorkspaceId === split.focusedWorkspaceId
      ? split
      : { ...split, focusedWorkspaceId }
  }
  return {
    ...split,
    columns: live.length === resolved.length ? resolved : normalized(live),
    focusedWorkspaceId
  }
}
