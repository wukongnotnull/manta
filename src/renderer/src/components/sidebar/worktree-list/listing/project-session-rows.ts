import { useMemo } from 'react'
import { folderWorkspaceToWorktree } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import { PINNED_GROUP_KEY } from '../../../../../../shared/sidebar-list/sections/group-keys'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { RenderRow } from './render-row'
import type { WorktreeItemRow } from './renderable-rows'

export function useProjectSessionRows(rows: RenderRow[], groupBy: WorktreeGroupBy): RenderRow[] {
  return useMemo(() => mergeProjectSessionRows(rows, groupBy), [rows, groupBy])
}

/** In project grouping, every project's git worktrees or folder workspaces collapse into one session list row. */
export function mergeProjectSessionRows(rows: RenderRow[], groupBy: WorktreeGroupBy): RenderRow[] {
  if (groupBy !== 'repo') {
    return rows
  }
  const result: RenderRow[] = []
  let merged: { row: WorktreeItemRow; worktrees: Worktree[] } | null = null
  const flush = (): void => {
    if (merged) {
      result.push({ ...merged.row, projectSessionWorktrees: merged.worktrees })
      merged = null
    }
  }
  for (const row of rows) {
    if (row.type === 'imported-worktrees-card' || row.type === 'new-external-worktrees-inbox') {
      continue
    }
    if (row.type === 'folder-workspace') {
      flush()
      const folderWorktree = folderWorkspaceToWorktree(row.folderWorkspace)
      result.push({
        type: 'item',
        rowKey: `project-sessions:folder:${row.key}`,
        sectionKey: `folder:${row.projectGroup.id}`,
        worktree: folderWorktree,
        repo: undefined,
        depth: 0,
        groupDepth: row.groupDepth,
        isLastLineageChild: false,
        lineageChildCount: 0,
        projectSessionWorktrees: [folderWorktree]
      })
      continue
    }
    if (row.type !== 'item' || row.sectionKey === PINNED_GROUP_KEY) {
      if (row.type === 'item' && row.sectionKey === PINNED_GROUP_KEY) {
        continue
      }
      if (row.type === 'header' && row.key === PINNED_GROUP_KEY) {
        continue
      }
      flush()
      result.push(row)
      continue
    }
    if (merged && merged.row.sectionKey === row.sectionKey) {
      if (!merged.worktrees.some((worktree) => worktree.id === row.worktree.id)) {
        merged.worktrees.push(row.worktree)
      }
      continue
    }
    flush()
    merged = {
      row: {
        ...row,
        depth: 0,
        isLastLineageChild: false,
        lineageChildCount: 0,
        lineageChildRefs: undefined,
        lineageGroupKey: undefined,
        lineageCollapsed: undefined,
        lineageDescendantIdentities: undefined,
        rowKey: `project-sessions:${row.sectionKey}`
      },
      worktrees: [row.worktree]
    }
  }
  flush()
  return result
}
