import { describe, expect, it } from 'vitest'
import type { ExecutionHostRegistryEntry } from '../../../../shared/execution-host/execution-host-registry-entry'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  EMPTY_NEW_SESSION_DRAFT_SELECTION,
  buildNewSessionHostOptions,
  buildNewSessionProjectOptionsForHost,
  reconcileNewSessionSelection,
  resolveInitialNewSessionSelection,
  selectNewSessionHost,
  selectNewSessionProject,
  selectNewSessionWorktreeMode,
  type NewSessionCatalogSnapshot
} from './new-session-selector-model'
import {
  readNewSessionDraftSelection,
  resetNewSessionDraftSelection,
  seedNewSessionDraftForRepo
} from './new-session-draft-store'

function makeHost(
  id: ExecutionHostRegistryEntry['id'],
  overrides: Partial<ExecutionHostRegistryEntry> = {}
): ExecutionHostRegistryEntry {
  return {
    id,
    kind: id === 'local' ? 'local' : id.startsWith('ssh:') ? 'ssh' : 'runtime',
    label: id === 'local' ? 'This computer' : id,
    detail: '',
    health: id === 'local' ? 'local' : 'available',
    ...overrides
  }
}

function makeRepo(id: string, overrides: Partial<Repo> = {}): Repo {
  return {
    id,
    path: `/repos/${id}`,
    displayName: id,
    badgeColor: '#000',
    addedAt: 1,
    kind: 'git',
    ...overrides
  }
}

function makeWorktree(id: string, repoId: string, overrides: Partial<Worktree> = {}): Worktree {
  return {
    id,
    repoId,
    path: `/worktrees/${id}`,
    head: 'abc1234',
    branch: 'refs/heads/main',
    isBare: false,
    isMainWorktree: false,
    displayName: id,
    comment: '',
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 0,
    ...overrides
  }
}

function makeFolderWorkspace(
  id: string,
  overrides: Partial<FolderWorkspace> = {}
): FolderWorkspace {
  return {
    id,
    projectGroupId: 'group-1',
    name: id,
    folderPath: `/folders/${id}`,
    connectionId: null,
    executionHostId: 'local',
    linkedTask: null,
    comment: '',
    createdAt: 1,
    updatedAt: 1,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 0,
    ...overrides
  }
}

describe('new-session-selector-model', () => {
  const localHost = makeHost('local')
  const remoteHost = makeHost('runtime:env-1', { label: 'Build Box', health: 'disconnected' })
  const sshHost = makeHost('ssh:target-1', { label: 'GPU Server', health: 'available' })

  const gitRepo = makeRepo('repo-git', { displayName: 'manta', kind: 'git' })
  const folderRepo = makeRepo('repo-folder', { displayName: 'CLI Project', kind: 'folder' })
  const remoteRepo = makeRepo('repo-remote', {
    displayName: 'remote-app',
    kind: 'git',
    executionHostId: 'runtime:env-1'
  })
  const standaloneFolder = makeFolderWorkspace('fw-1', { name: 'Scratch Notes' })

  const mainWorktree = makeWorktree('wt-main', 'repo-git', { isMainWorktree: true })
  const featureWorktree = makeWorktree('wt-feat', 'repo-git', {
    isMainWorktree: false,
    branch: 'refs/heads/feat/demo'
  })

  const baseCatalog: NewSessionCatalogSnapshot = {
    hosts: [remoteHost, localHost, sshHost],
    repos: [gitRepo, folderRepo, remoteRepo],
    folderWorkspaces: [standaloneFolder],
    projectGroups: [],
    worktreesByRepo: { 'repo-git': [mainWorktree, featureWorktree] },
    activeWorktreeId: null,
    activeRepoId: null
  }

  it('orders local host first and preserves disconnected remote hosts with connect actions', () => {
    const options = buildNewSessionHostOptions([remoteHost, localHost, sshHost])
    expect(options.map((o) => o.hostId)).toEqual(['local', 'runtime:env-1', 'ssh:target-1'])
    expect(options[0]?.isConnected).toBe(true)
    expect(options[1]?.isConnected).toBe(false)
    expect(options[1]?.connectAction).toEqual({ kind: 'runtime', environmentId: 'env-1' })
    expect(options[2]?.isConnected).toBe(true)
    expect(options[2]?.connectAction).toBeNull()
  })

  it('lists both git repos, non-git folder repos, and standalone folder workspaces for the selected host', () => {
    const localProjects = buildNewSessionProjectOptionsForHost('local', baseCatalog)
    expect(localProjects.map((p) => ({ name: p.displayName, isGit: p.isGit }))).toEqual([
      { name: 'manta', isGit: true },
      { name: 'CLI Project', isGit: false },
      { name: 'Scratch Notes', isGit: false }
    ])

    const remoteProjects = buildNewSessionProjectOptionsForHost('runtime:env-1', baseCatalog)
    expect(remoteProjects.map((p) => ({ name: p.displayName, isGit: p.isGit }))).toEqual([
      { name: 'remote-app', isGit: true }
    ])

    const sshProjects = buildNewSessionProjectOptionsForHost('ssh:target-1', baseCatalog)
    expect(sshProjects).toEqual([])
  })

  it('initializes from active non-main worktree, active folder workspace, or locked project window', () => {
    const fromFeature = resolveInitialNewSessionSelection({
      ...baseCatalog,
      activeWorktreeId: 'wt-feat'
    })
    expect(fromFeature.hostId).toBe('local')
    expect(fromFeature.project).toEqual({ kind: 'repo', repoId: 'repo-git' })
    expect(fromFeature.worktreeMode).toEqual({ kind: 'existing-worktree', worktreeId: 'wt-feat' })

    const fromFolder = resolveInitialNewSessionSelection({
      ...baseCatalog,
      activeWorktreeId: 'folder:fw-1'
    })
    expect(fromFolder.hostId).toBe('local')
    expect(fromFolder.project).toEqual({ kind: 'folder-workspace', folderWorkspaceId: 'fw-1' })
    expect(fromFolder.worktreeMode).toEqual({ kind: 'local-checkout' })

    const fromLocked = resolveInitialNewSessionSelection({
      ...baseCatalog,
      activeWorktreeId: 'wt-feat',
      lockedProjectRepoId: 'repo-remote'
    })
    expect(fromLocked.hostId).toBe('runtime:env-1')
    expect(fromLocked.project).toEqual({ kind: 'repo', repoId: 'repo-remote' })
    expect(fromLocked.worktreeMode).toEqual({ kind: 'local-checkout' })
  })

  it('cascades host and project changes while preserving agent/options and blocking worktree on non-git projects', () => {
    const seeded = {
      ...resolveInitialNewSessionSelection({ ...baseCatalog, activeWorktreeId: 'wt-feat' }),
      agent: 'claude' as const,
      options: { model: 'sonnet' }
    }

    const withNewWt = selectNewSessionWorktreeMode(
      seeded,
      { kind: 'new-worktree' },
      {
        isGitProject: true,
        defaultBaseBranch: 'main'
      }
    )
    expect(withNewWt.worktreeMode).toEqual({ kind: 'new-worktree' })
    expect(withNewWt.baseBranch).toBe('main')

    // Switching host picks the first project on the new host, resets worktree & baseBranch, preserves agent/options
    const switchedHost = selectNewSessionHost(withNewWt, 'runtime:env-1', baseCatalog)
    expect(switchedHost.hostId).toBe('runtime:env-1')
    expect(switchedHost.project).toEqual({ kind: 'repo', repoId: 'repo-remote' })
    expect(switchedHost.worktreeMode).toEqual({ kind: 'local-checkout' })
    expect(switchedHost.baseBranch).toBeNull()
    expect(switchedHost.agent).toBe('claude')
    expect(switchedHost.options).toEqual({ model: 'sonnet' })

    // Non-git project blocks new-worktree and existing-worktree modes
    const folderSelected = selectNewSessionProject(withNewWt, {
      kind: 'repo',
      repoId: 'repo-folder'
    })
    const blocked = selectNewSessionWorktreeMode(
      folderSelected,
      { kind: 'new-worktree' },
      {
        isGitProject: false,
        defaultBaseBranch: 'main'
      }
    )
    expect(blocked.worktreeMode).toEqual({ kind: 'local-checkout' })
    expect(blocked.baseBranch).toBeNull()
  })

  it('reconciles back to local-checkout when a selected existing worktree is deleted', () => {
    const initial = resolveInitialNewSessionSelection({
      ...baseCatalog,
      activeWorktreeId: 'wt-feat'
    })
    const reconciled = reconcileNewSessionSelection(initial, {
      ...baseCatalog,
      worktreesByRepo: { 'repo-git': [mainWorktree] }
    })
    expect(reconciled.worktreeMode).toEqual({ kind: 'local-checkout' })
  })

  it('preserves launchSurface across initialization, reconciliation, and target changes', () => {
    const uninitializedTerminal = {
      ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
      launchSurface: 'terminal' as const
    }
    const initialized = reconcileNewSessionSelection(uninitializedTerminal, {
      ...baseCatalog,
      activeWorktreeId: 'wt-feat'
    })
    expect(initialized.launchSurface).toBe('terminal')

    const switchedHost = selectNewSessionHost(initialized, 'runtime:env-1', baseCatalog)
    expect(switchedHost.launchSurface).toBe('terminal')

    const switchedProject = selectNewSessionProject(initialized, {
      kind: 'repo',
      repoId: 'repo-folder'
    })
    expect(switchedProject.launchSurface).toBe('terminal')

    const switchedWorktreeMode = selectNewSessionWorktreeMode(
      initialized,
      { kind: 'new-worktree' },
      { isGitProject: true, defaultBaseBranch: 'main' }
    )
    expect(switchedWorktreeMode.launchSurface).toBe('terminal')
  })

  it('seeds a repo draft in terminal or default chat launch surface', () => {
    resetNewSessionDraftSelection()

    seedNewSessionDraftForRepo(remoteRepo, 'terminal')
    expect(readNewSessionDraftSelection()).toMatchObject({
      initialized: true,
      hostId: 'runtime:env-1',
      project: { kind: 'repo', repoId: 'repo-remote' },
      worktreeMode: { kind: 'local-checkout' },
      baseBranch: null,
      launchSurface: 'terminal'
    })

    seedNewSessionDraftForRepo(gitRepo)
    expect(readNewSessionDraftSelection()).toMatchObject({
      initialized: true,
      hostId: 'local',
      project: { kind: 'repo', repoId: 'repo-git' },
      launchSurface: 'chat'
    })
  })
})
