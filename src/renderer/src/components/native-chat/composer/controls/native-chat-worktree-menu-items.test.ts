import { describe, expect, it, vi } from 'vitest'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { DetectedWorktree, Worktree } from '../../../../../../shared/worktree/types'
import {
  buildNativeChatWorktreeMenuItems,
  importExternalWorktreeForMenu
} from './native-chat-worktree-menu-items'

function makeWorktree(overrides: Partial<Worktree> = {}): Worktree {
  const path = overrides.path ?? '/repo/main'
  return {
    id: overrides.id ?? `repo-1::${path}`,
    repoId: overrides.repoId ?? 'repo-1',
    path,
    head: 'abc1234',
    branch: 'refs/heads/main',
    isBare: false,
    isMainWorktree: false,
    displayName: 'main',
    comment: '',
    linkedIssue: null,
    linkedLinearIssue: null,
    linkedPR: null,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 0,
    ...overrides
  }
}

function makeRepo(overrides: Partial<Repo> = {}): Repo {
  return {
    id: 'repo-1',
    path: '/repo/main',
    displayName: 'manta',
    badgeColor: '#000000',
    addedAt: 0,
    ...overrides
  }
}

function makeDetected(overrides: Partial<DetectedWorktree> = {}): DetectedWorktree {
  return {
    ...makeWorktree(overrides),
    ownership: 'external',
    selectedCheckout: false,
    visible: false,
    ...overrides
  }
}

describe('buildNativeChatWorktreeMenuItems', () => {
  it('merges discoverable external worktrees while keeping agent scratch and custom hidden sources excluded', () => {
    const main = makeWorktree({
      id: 'repo-1::/repo/main',
      path: '/repo/main',
      isMainWorktree: true,
      displayName: 'manta'
    })
    const managed = makeWorktree({
      id: 'repo-1::/workspaces/feat-a',
      path: '/workspaces/feat-a',
      displayName: 'feat-a'
    })
    const importedExternal = makeWorktree({
      id: 'repo-1::/external/imported',
      path: '/external/imported',
      displayName: 'imported'
    })
    const legacy = makeWorktree({
      id: 'repo-1::/legacy/old',
      path: '/legacy/old',
      displayName: 'legacy'
    })

    const detected: DetectedWorktree[] = [
      makeDetected({
        ...main,
        ownership: 'orca-managed',
        selectedCheckout: true,
        visible: true
      }),
      makeDetected({
        ...managed,
        ownership: 'orca-managed',
        visible: true
      }),
      makeDetected({
        ...importedExternal,
        ownership: 'external',
        visible: true
      }),
      makeDetected({
        ...legacy,
        ownership: 'unknown-legacy',
        visible: true
      }),
      makeDetected({
        id: 'repo-1::/external/audit',
        path: '/external/audit',
        branch: 'refs/heads/project_optimization_audit',
        displayName: '',
        ownership: 'external',
        visible: false
      }),
      makeDetected({
        id: 'repo-1::/repo/main/.claude/worktrees/temp',
        path: '/repo/main/.claude/worktrees/temp',
        displayName: 'temp',
        ownership: 'agent-scratch',
        visible: false,
        visibilitySource: { kind: 'built-in', id: 'claude' }
      }),
      makeDetected({
        id: 'repo-1::/blocked/custom-wt',
        path: '/blocked/custom-wt',
        displayName: 'custom-wt',
        ownership: 'external',
        visible: false,
        visibilitySource: { kind: 'custom', id: 'blocked' }
      }),
      makeDetected({
        id: 'repo-1::/external/removing-wt',
        path: '/external/removing-wt',
        displayName: 'removing-wt',
        ownership: 'external',
        visible: false,
        removing: true
      })
    ]

    const items = buildNativeChatWorktreeMenuItems(
      [main, managed, importedExternal, legacy],
      detected,
      'local'
    )

    expect(
      items.map((item) => ({
        id: item.worktree.id,
        displayName: item.worktree.displayName,
        isExternal: item.isExternal,
        needsImport: item.needsImport
      }))
    ).toEqual([
      { id: 'repo-1::/repo/main', displayName: 'manta', isExternal: false, needsImport: false },
      {
        id: 'repo-1::/workspaces/feat-a',
        displayName: 'feat-a',
        isExternal: false,
        needsImport: false
      },
      {
        id: 'repo-1::/external/imported',
        displayName: 'imported',
        isExternal: true,
        needsImport: false
      },
      { id: 'repo-1::/legacy/old', displayName: 'legacy', isExternal: false, needsImport: false },
      {
        id: 'repo-1::/external/audit',
        displayName: 'project_optimization_audit',
        isExternal: true,
        needsImport: true
      }
    ])
  })

  it('scopes merged worktrees strictly to the requested execution host', () => {
    const runtimeHost: ExecutionHostId = 'runtime:env-1'
    const localMain = makeWorktree({
      id: 'repo-1::/local/main',
      path: '/local/main',
      isMainWorktree: true,
      displayName: 'local-main',
      hostId: 'local'
    })
    const remoteMain = makeWorktree({
      id: 'repo-1::/remote/main',
      path: '/remote/main',
      isMainWorktree: true,
      displayName: 'remote-main',
      runtimeOwnerEnvironmentId: 'env-1'
    })
    const localExternal = makeDetected({
      id: 'repo-1::/local/ext',
      path: '/local/ext',
      displayName: 'local-ext',
      hostId: 'local',
      ownership: 'external',
      visible: false
    })
    const remoteExternal = makeDetected({
      id: 'repo-1::/remote/ext',
      path: '/remote/ext',
      displayName: 'remote-ext',
      runtimeOwnerEnvironmentId: 'env-1',
      ownership: 'external',
      visible: false
    })

    const items = buildNativeChatWorktreeMenuItems(
      [localMain, remoteMain],
      [localExternal, remoteExternal],
      runtimeHost
    )

    expect(items.map((item) => item.worktree.id)).toEqual([
      'repo-1::/remote/main',
      'repo-1::/remote/ext'
    ])
  })
})

describe('importExternalWorktreeForMenu', () => {
  it('merges importedExternalWorktreePaths on the matching host and returns the refreshed worktree', async () => {
    const hostId: ExecutionHostId = 'ssh:box-1'
    const external = makeWorktree({
      id: 'repo-1::/remote/ext',
      path: '/remote/ext',
      displayName: 'ext',
      hostId
    })
    const refreshed = { ...external, displayName: 'ext-refreshed' }
    const repo = makeRepo({
      path: '/remote/main',
      executionHostId: hostId,
      importedExternalWorktreePaths: ['/remote/existing'],
      externalWorktreeInboxBaselinePaths: ['/remote/existing']
    })

    let visibleAfterRefresh: Worktree[] = []
    const updateRepo = vi.fn().mockResolvedValue(true)
    const fetchWorktrees = vi.fn().mockImplementation(async () => {
      visibleAfterRefresh = [refreshed]
      return true
    })

    const result = await importExternalWorktreeForMenu({
      repoId: 'repo-1',
      hostId,
      worktree: external,
      getState: () => ({
        repos: [repo],
        settings: {},
        worktreesByRepo: { 'repo-1': visibleAfterRefresh },
        updateRepo,
        fetchWorktrees
      })
    })

    expect(updateRepo).toHaveBeenCalledWith(
      'repo-1',
      {
        importedExternalWorktreePaths: ['/remote/existing', '/remote/ext'],
        externalWorktreeInboxBaselinePaths: ['/remote/existing', '/remote/ext']
      },
      { hostId }
    )
    expect(fetchWorktrees).toHaveBeenCalledWith('repo-1', {
      requireAuthoritative: true,
      executionHostId: hostId
    })
    expect(result).toEqual({ ok: true, worktree: refreshed })
  })

  it('reports failure without switching when persisting the imported path fails', async () => {
    const external = makeWorktree({
      id: 'repo-1::/ext/fail',
      path: '/ext/fail',
      displayName: 'fail'
    })
    const repo = makeRepo()

    const updateRepo = vi.fn().mockResolvedValue(false)
    const fetchWorktrees = vi.fn()

    const result = await importExternalWorktreeForMenu({
      repoId: 'repo-1',
      hostId: 'local',
      worktree: external,
      getState: () => ({
        repos: [repo],
        settings: {},
        worktreesByRepo: {},
        updateRepo,
        fetchWorktrees
      })
    })

    expect(fetchWorktrees).not.toHaveBeenCalled()
    expect(result).toEqual({ ok: false })
  })
})
