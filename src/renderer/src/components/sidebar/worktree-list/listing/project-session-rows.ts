import { useMemo } from 'react'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { folderWorkspaceToWorktree } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import {
  getWorktreeSubgroupKey,
  PINNED_GROUP_KEY
} from '../../../../../../shared/sidebar-list/sections/group-keys'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import { getWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { RenderRow } from './render-row'
import type { WorktreeItemRow } from './renderable-rows'

const EMPTY_COLLAPSED: ReadonlySet<string> = new Set()

export function useProjectSessionRows(
  rows: RenderRow[],
  groupBy: WorktreeGroupBy,
  collapsedGroups: ReadonlySet<string> = EMPTY_COLLAPSED
): RenderRow[] {
  return useMemo(
    () => mergeProjectSessionRows(rows, groupBy, collapsedGroups),
    [rows, groupBy, collapsedGroups]
  )
}

/**
 * In folder grouping (`repo`), single-worktree repos and folder workspaces collapse into one session list row.
 * Git repos with multiple worktrees split into collapsible worktree subgroups, each holding its own session list.
 */
export function mergeProjectSessionRows(
  rows: RenderRow[],
  groupBy: WorktreeGroupBy,
  collapsedGroups: ReadonlySet<string> = EMPTY_COLLAPSED
): RenderRow[] {
  if (groupBy !== 'repo') {
    return rows
  }
  const result: RenderRow[] = []
  let currentHeaderDepth = 0
  let merged: {
    row: WorktreeItemRow
    parentHeaderDepth: number
    worktrees: Worktree[]
    worktreeIdentities: Set<string>
  } | null = null
  const flush = (): void => {
    if (!merged) {
      return
    }
    if (merged.worktrees.length <= 1) {
      result.push({ ...merged.row, projectSessionWorktrees: merged.worktrees })
      merged = null
      return
    }
    const subgroupDepth = merged.parentHeaderDepth + 1
    for (const worktree of merged.worktrees) {
      const subgroupKey = getWorktreeSubgroupKey(worktree)
      result.push({
        type: 'header',
        key: subgroupKey,
        collapseKey: subgroupKey,
        label: resolveWorktreeDisplayName(worktree),
        count: 1,
        icon: { kind: 'worktree' },
        worktree,
        projectGroupDepth: subgroupDepth,
        worktreeIds: [worktree.id]
      })
      if (!collapsedGroups.has(subgroupKey)) {
        result.push({
          ...merged.row,
          rowKey: `project-sessions:${merged.row.sectionKey}:worktree:${getWorktreeHostIdentity(worktree)}`,
          sectionKey: subgroupKey,
          worktree,
          depth: 0,
          groupDepth: subgroupDepth,
          projectSessionWorktrees: [worktree]
        })
      }
    }
    merged = null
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
      if (row.type === 'header') {
        currentHeaderDepth = row.projectGroupDepth ?? 0
      }
      result.push(row)
      continue
    }
    const identity = getWorktreeHostIdentity(row.worktree)
    if (merged && merged.row.sectionKey === row.sectionKey) {
      if (!merged.worktreeIdentities.has(identity)) {
        merged.worktreeIdentities.add(identity)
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
      parentHeaderDepth: currentHeaderDepth,
      worktrees: [row.worktree],
      worktreeIdentities: new Set([identity])
    }
  }
  flush()
  return result
}
