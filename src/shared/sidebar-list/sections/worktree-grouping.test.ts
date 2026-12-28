import { describe, expect, it } from 'vitest'
import type { FolderWorkspace } from '../../folder-workspaces/folder-workspace-types'
import type { ProjectGroup } from '../../project/groups/project-group-types'
import type { Repo } from '../../repository/repo-types'
import { cloneDefaultWorkspaceStatuses } from '../../workspace/status/workspace-statuses'
import type { Worktree } from '../../worktree/types'
import { sortWorktreesByStamps } from '../sorting/smart-sort'
import { buildOrderedGroups } from './worktree-grouping'

const repo: Repo = {
  id: 'repo-1',
  path: '/repo',
  displayName: 'repo',
  badgeColor: '#000000',
  addedAt: 0
}

function worktree(id: string, lastActivityAt: number, createdAt?: number): Worktree {
  return {
    id,
    repoId: repo.id,
    path: `/wt/${id}`,
    branch: `refs/heads/${id}`,
    head: 'abc',
    isBare: false,
    isMainWorktree: false,
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    comment: '',
    isUnread: false,
    isPinned: false,
    displayName: id,
    sortOrder: 0,
    lastActivityAt,
    ...(createdAt === undefined ? {} : { createdAt })
  }
}

function localNoon(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day, 12).getTime()
}

describe('buildOrderedGroups date grouping', () => {
  it('groups worktrees and folder workspaces by local activity date, newest date first', () => {
    const today = localNoon(2026, 12, 28)
    const yesterday = localNoon(2026, 12, 27)
    const older = localNoon(2026, 12, 25)
    const group: ProjectGroup = {
      id: 'group-1',
      name: 'Group',
      parentPath: null,
      parentGroupId: null,
      createdFrom: 'manual',
      tabOrder: 0,
      isCollapsed: false,
      color: null,
      createdAt: 0,
      updatedAt: 0
    }
    const folderWorkspace: FolderWorkspace = {
      id: 'folder-1',
      projectGroupId: group.id,
      name: 'folder workspace',
      folderPath: '/folder',
      linkedTask: null,
      comment: '',
      isArchived: false,
      isUnread: false,
      isPinned: false,
      sortOrder: 0,
      lastActivityAt: yesterday,
      createdAt: yesterday,
      updatedAt: yesterday
    }

    const groups = buildOrderedGroups({
      groupBy: 'date',
      naturalWorktrees: [
        worktree('older', older),
        worktree('today-b', today),
        worktree('yesterday', yesterday),
        worktree('created-yesterday', 0, yesterday),
        worktree('today-a', today)
      ],
      repoMap: new Map([[repo.id, repo]]),
      prGroupOf: () => 'in-progress',
      workspaceStatuses: cloneDefaultWorkspaceStatuses(),
      projectIndex: null,
      placeholderRepoIds: new Set(),
      importedWorktreesByRepo: new Map(),
      newExternalWorktreesInboxByRepo: new Map(),
      pendingByRepo: new Map(),
      repoOrder: undefined,
      projectOrderBy: 'manual',
      folderWorkspaces: [{ folderWorkspace, projectGroup: group }]
    })

    expect(groups.map(([key]) => key)).toEqual([
      'date:2026-12-28',
      'date:2026-12-27',
      'date:2026-12-25'
    ])
    expect(groups[0]?.[1].items.map((row) => row.id)).toEqual(['today-b', 'today-a'])
    expect(groups[1]?.[1].items.map((row) => row.id)).toEqual(['yesterday', 'created-yesterday'])
    expect(groups[1]?.[1].folderWorkspaces?.map((row) => row.folderWorkspace.id)).toEqual([
      'folder-1'
    ])
  })

  it('orders items inside each date group by createdAt or lastActivityAt in asc or desc direction', () => {
    const day = localNoon(2026, 12, 28)
    const rows = [
      worktree('early-create-late-update', day + 300, day + 10),
      worktree('mid-create-early-update', day + 100, day + 20),
      worktree('late-create-mid-update', day + 200, day + 30)
    ]
    const repoMap = new Map([[repo.id, repo]])
    const orderIds = (sortBy: 'recent' | 'created', sortDirection: 'asc' | 'desc'): string[] => {
      const sorted = sortWorktreesByStamps([...rows], sortBy, repoMap, sortDirection)
      const groups = buildOrderedGroups({
        groupBy: 'date',
        sortBy,
        sortDirection,
        naturalWorktrees: sorted,
        repoMap,
        prGroupOf: () => 'in-progress',
        workspaceStatuses: cloneDefaultWorkspaceStatuses(),
        projectIndex: null,
        placeholderRepoIds: new Set(),
        importedWorktreesByRepo: new Map(),
        newExternalWorktreesInboxByRepo: new Map(),
        pendingByRepo: new Map(),
        repoOrder: undefined,
        projectOrderBy: 'manual'
      })
      return groups[0]?.[1].items.map((row) => row.id) ?? []
    }

    expect(orderIds('recent', 'desc')).toEqual([
      'early-create-late-update',
      'late-create-mid-update',
      'mid-create-early-update'
    ])
    expect(orderIds('recent', 'asc')).toEqual([
      'mid-create-early-update',
      'late-create-mid-update',
      'early-create-late-update'
    ])
    expect(orderIds('created', 'desc')).toEqual([
      'late-create-mid-update',
      'mid-create-early-update',
      'early-create-late-update'
    ])
    expect(orderIds('created', 'asc')).toEqual([
      'early-create-late-update',
      'mid-create-early-update',
      'late-create-mid-update'
    ])
  })
})
