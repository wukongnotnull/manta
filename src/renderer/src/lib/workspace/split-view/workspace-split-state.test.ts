import { describe, expect, it } from 'vitest'
import {
  EMPTY_WORKSPACE_SPLIT,
  addSplitColumn,
  moveSplitSeam,
  removeSplitColumn,
  resizeSplitColumnForPanes,
  resolveSplitColumns,
  syncSplit,
  type WorkspaceSplit
} from './workspace-split-state'

const at = (workspaceId: string) => ({ workspaceId, hostId: null })
const ids = (split: WorkspaceSplit) => split.columns.map((column) => column.workspaceId)
const total = (split: WorkspaceSplit) =>
  split.columns.reduce((sum, column) => sum + column.fraction, 0)
const allLive = () => true

const ab = addSplitColumn(EMPTY_WORKSPACE_SPLIT, at('a'), at('b'))

describe('workspace split columns', () => {
  it('adds right of the active column, never twice, and keeps the shares whole', () => {
    expect(ids(ab)).toEqual(['a', 'b'])
    const acb = addSplitColumn(ab, at('a'), at('c'))
    expect(ids(acb)).toEqual(['a', 'c', 'b'])
    expect(total(acb)).toBeCloseTo(1)
    expect(addSplitColumn(acb, at('a'), at('b'))).toBe(acb)
  })

  it('puts a newly active workspace in the focused column before and after the commit', () => {
    const focusedB = syncSplit(ab, at('b'), allLive)
    expect(resolveSplitColumns(focusedB, at('c')).map((column) => column.workspaceId)).toEqual([
      'a',
      'c'
    ])
    const committed = syncSplit(focusedB, at('c'), allLive)
    expect(ids(committed)).toEqual(['a', 'c'])
    expect(committed.focusedWorkspaceId).toBe('c')
    expect(syncSplit(committed, at('c'), allLive)).toBe(committed)
  })

  it('keeps the columns while no workspace is active', () => {
    expect(resolveSplitColumns(ab, null)).toEqual([])
    expect(ids(syncSplit(ab, null, allLive))).toEqual(['a', 'b'])
  })

  it('drops gone workspaces and ends the split at one column', () => {
    const abc = addSplitColumn(syncSplit(ab, at('b'), allLive), at('b'), at('c'))
    const withoutB = syncSplit(abc, at('c'), (id) => id !== 'b')
    expect(ids(withoutB)).toEqual(['a', 'c'])
    expect(total(withoutB)).toBeCloseTo(1)
    expect(removeSplitColumn(withoutB, 'a')).toBe(EMPTY_WORKSPACE_SPLIT)
  })

  it("gives a new column one pane's share beside a column of two", () => {
    const split = addSplitColumn(EMPTY_WORKSPACE_SPLIT, at('a'), at('b'), 2)
    expect(split.columns.map((column) => column.fraction)).toEqual([2 / 3, 1 / 3])
  })

  it('gives a column room for its panes and takes it back', () => {
    const wider = resizeSplitColumnForPanes(ab, 'b', 1, 2)
    expect(wider.columns.map((column) => column.fraction)).toEqual([1 / 3, 2 / 3])
    const back = resizeSplitColumnForPanes(wider, 'b', 2, 1)
    expect(back.columns[0]!.fraction).toBeCloseTo(0.5)
  })

  it('moves a seam without shrinking a column below the minimum', () => {
    const moved = moveSplitSeam(ab, 0, 0.9, 0.3, 0.3)
    expect(moved.columns[0]!.fraction).toBeCloseTo(0.7)
    expect(moved.columns[1]!.fraction).toBeCloseTo(0.3)
    expect(moveSplitSeam(ab, 0, 0.1, 0.8, 0.8)).toBe(ab)
  })
})
