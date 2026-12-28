import type { FolderWorkspace } from '../../folder-workspaces/folder-workspace-types'
import type { ProjectGroup } from '../../project/groups/project-group-types'
import { LOCAL_EXECUTION_HOST_ID } from '../../execution-host/execution-host'
import { getFolderWorkspaceHostId } from '../../folder-workspaces/folder-workspace-host-id'
import type { WorkspaceStatusDefinition } from '../../worktree/types'
import {
  getWorkspaceStatus,
  getWorkspaceStatusGroupKey
} from '../../workspace/status/workspace-statuses'
import { ALL_GROUP_KEY } from '../sections/group-keys'
import { getDateGroupKeyForActivity } from '../sections/date-groups'
import { getPRLaneKey } from '../../workspace-view/workspace-pr-groups'
import { compareCodePoints, compareSidebarText } from '../sorting/text-order'
import type {
  WorkspaceSortBy,
  WorkspaceSortDirection
} from '../../workspace-view/workspace-row-sort'
import type { WorktreeGroupBy } from '../row-types'

/** Carry the owning ProjectGroup through emission: FolderWorkspaceRow requires it and emitters cannot resolve owners. */
export type RenderableFolderWorkspace = {
  folderWorkspace: FolderWorkspace
  projectGroup: ProjectGroup
}

/** Resolve membership before grouping so every mode renders the same folder workspaces (#15362); modes choose lanes only. */
export function getRenderableFolderWorkspaces(
  folderWorkspaces: readonly FolderWorkspace[],
  projectGroups: readonly ProjectGroup[]
): RenderableFolderWorkspace[] {
  const projectGroupsById = new Map(projectGroups.map((group) => [group.id, group]))
  const renderable: RenderableFolderWorkspace[] = []
  for (const folderWorkspace of folderWorkspaces) {
    const projectGroup = projectGroupsById.get(folderWorkspace.projectGroupId)
    // A group filtered out for host visibility legitimately hides its workspaces.
    if (!projectGroup) {
      continue
    }
    // Stamp an unstamped folder the way catalog adoption does, so its card, label and section name
    // the host it runs on (folder-workspace-execution-host.ts).
    const hostId = folderWorkspace.executionHostId
      ? null
      : getFolderWorkspaceHostId(folderWorkspace, projectGroups)
    renderable.push({
      folderWorkspace:
        hostId && hostId !== LOCAL_EXECUTION_HOST_ID
          ? { ...folderWorkspace, executionHostId: hostId }
          : folderWorkspace,
      projectGroup
    })
  }
  return renderable
}

/** Switch exhaustively so new grouping modes cannot silently hide folder workspaces again. */
export function getFolderWorkspaceLaneKey(
  pair: RenderableFolderWorkspace,
  groupBy: Exclude<WorktreeGroupBy, 'repo'>,
  workspaceStatuses: readonly WorkspaceStatusDefinition[]
): string {
  switch (groupBy) {
    case 'workspace-status':
      return getWorkspaceStatusGroupKey(getWorkspaceStatus(pair.folderWorkspace, workspaceStatuses))
    case 'pr-status':
      // Folders cannot resolve a PR; match worktrees without one in the in-progress lane.
      return getPRLaneKey('in-progress')
    case 'date':
      return getDateGroupKeyForActivity(
        pair.folderWorkspace.lastActivityAt,
        pair.folderWorkspace.createdAt
      )
    case 'none':
      return ALL_GROUP_KEY
  }
}

type FolderWorkspaceDisplayOrder = Pick<
  FolderWorkspace,
  'id' | 'name' | 'sortOrder' | 'manualOrder' | 'executionHostId' | 'lastActivityAt' | 'createdAt'
>

function finiteOr0(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? value : 0
}

/** Match project-group ordering: user rank, then name. */
export function compareFolderWorkspacesForDisplay(
  left: Pick<FolderWorkspace, 'id' | 'name' | 'sortOrder' | 'manualOrder' | 'executionHostId'>,
  right: Pick<FolderWorkspace, 'id' | 'name' | 'sortOrder' | 'manualOrder' | 'executionHostId'>
): number {
  const leftOrder = left.manualOrder ?? left.sortOrder
  const rightOrder = right.manualOrder ?? right.sortOrder
  return (
    rightOrder - leftOrder ||
    compareSidebarText(left.name, right.name) ||
    compareCodePoints(left.executionHostId ?? '', right.executionHostId ?? '') ||
    compareCodePoints(left.id, right.id)
  )
}

export function compareFolderWorkspacesForSort(
  left: FolderWorkspaceDisplayOrder,
  right: FolderWorkspaceDisplayOrder,
  sortBy?: WorkspaceSortBy,
  sortDirection: WorkspaceSortDirection = 'desc'
): number {
  if (!sortBy || sortBy === 'manual') {
    return compareFolderWorkspacesForDisplay(left, right)
  }
  const byIdentity = (): number =>
    compareSidebarText(left.name, right.name) ||
    compareCodePoints(left.executionHostId ?? '', right.executionHostId ?? '') ||
    compareCodePoints(left.id, right.id)
  const applyDirection = (descCmp: number): number =>
    descCmp === 0 ? 0 : sortDirection === 'asc' ? -descCmp : descCmp
  switch (sortBy) {
    case 'recent':
    case 'smart': {
      const a = finiteOr0(left.lastActivityAt)
      const b = finiteOr0(right.lastActivityAt)
      return applyDirection(a > b ? -1 : a < b ? 1 : 0) || byIdentity()
    }
    case 'created': {
      const a = finiteOr0(left.createdAt)
      const b = finiteOr0(right.createdAt)
      return applyDirection(a > b ? -1 : a < b ? 1 : 0) || byIdentity()
    }
    case 'name':
    case 'repo':
      return (
        (sortDirection === 'asc'
          ? compareSidebarText(left.name, right.name)
          : compareSidebarText(right.name, left.name)) ||
        compareCodePoints(left.executionHostId ?? '', right.executionHostId ?? '') ||
        compareCodePoints(left.id, right.id)
      )
  }
}
