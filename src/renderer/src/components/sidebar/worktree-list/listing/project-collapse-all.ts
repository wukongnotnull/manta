import { recordCollapsedGroupChanges } from '@/store/slices/ui/collapsed-group-toggle'
import type { AppState } from '@/store/types'
import { folderWorkspaceToWorktree } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import {
  isProjectGroupHeaderKey,
  isProjectOrPinnedSectionGroupKey
} from '../../../../../../shared/sidebar-list/sections/group-keys'
import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { getIndexedAllWorktrees } from '@/store/slices/worktrees/listing/worktree-catalog-index'
import { getSessionRowDateGroupKey, getSessionRowStatusGroupKey } from './use-date-session-rows'
import { computeUnmountedSidebarRows } from './visible-worktrees'

export function getRenderedDateCollapseKeys(state: AppState): string[] {
  const projection = state.agentStatusByPaneKey.projection
  const worktrees = [
    ...getIndexedAllWorktrees(selectWorktreesByRepo(state)).filter(
      (worktree) => !worktree.isArchived
    ),
    ...selectFolderWorkspaces(state)
      .filter((folder) => !folder.isArchived)
      .map(folderWorkspaceToWorktree)
  ]
  const keys = new Set<string>()
  for (const worktree of worktrees) {
    for (const row of projection.list(worktree.id)) {
      if ((row.lineage?.depth ?? 0) === 0) {
        keys.add(getSessionRowDateGroupKey(row, worktree))
      }
    }
  }
  return [...keys]
}

export function getRenderedStatusCollapseKeys(state: AppState): string[] {
  const projection = state.agentStatusByPaneKey.projection
  const worktrees = [
    ...getIndexedAllWorktrees(selectWorktreesByRepo(state)).filter(
      (worktree) => !worktree.isArchived
    ),
    ...selectFolderWorkspaces(state)
      .filter((folder) => !folder.isArchived)
      .map(folderWorkspaceToWorktree)
  ]
  const keys = new Set<string>()
  for (const worktree of worktrees) {
    for (const row of projection.list(worktree.id)) {
      if ((row.lineage?.depth ?? 0) === 0) {
        keys.add(getSessionRowStatusGroupKey(row))
      }
    }
  }
  return [...keys]
}

export function getRenderedProjectCollapseKeys(
  rows: readonly HostSectionRow[],
  visibleKeys?: readonly string[]
): string[] {
  const keys = new Set(visibleKeys)
  for (const row of rows) {
    if (row.type !== 'header') {
      continue
    }
    const key = row.collapseKey ?? row.key
    if (isProjectOrPinnedSectionGroupKey(key)) {
      keys.add(key)
    }
  }
  return [...keys]
}

export function areAllProjectsCollapsed(
  projectKeys: readonly string[],
  collapsedGroups: ReadonlySet<string>
): boolean {
  return projectKeys.length > 0 && projectKeys.every((key) => collapsedGroups.has(key))
}

export function setAllProjectsCollapsed(
  collapsedGroups: ReadonlySet<string>,
  projectKeys: readonly string[],
  collapsed: boolean
): Set<string> {
  let keys = projectKeys
  // Reveal nested headers without lifting host or workspace filters.
  if (!collapsed && projectKeys.some(isProjectGroupHeaderKey)) {
    const expanded = new Set([...collapsedGroups].filter((key) => !isProjectGroupHeaderKey(key)))
    keys = getRenderedProjectCollapseKeys(computeUnmountedSidebarRows(expanded), projectKeys)
  }
  const next = new Set(collapsedGroups)
  for (const key of keys) {
    if (collapsed) {
      next.add(key)
    } else {
      next.delete(key)
    }
  }
  return recordCollapsedGroupChanges(collapsedGroups, next, keys)
}
