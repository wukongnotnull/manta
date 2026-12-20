import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { FolderWorkspace } from '../../../../../shared/folder-workspaces/folder-workspace-types'
import type { AgentLaunchSettingsOwner } from '@/runtime/agent-launch-settings/agent-launch-settings-transport'

const launchMocks = vi.hoisted(() => ({
  launchAgentInNewTabWithOutcome: vi.fn(),
  activateAndRevealWorktree: vi.fn(),
  activateAndRevealFolderWorkspaceWithOutcome: vi.fn(),
  readHostAgentLaunchDefaults: vi.fn()
}))

vi.mock('@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab', () => ({
  launchAgentInNewTabWithOutcome: launchMocks.launchAgentInNewTabWithOutcome
}))

vi.mock('@/lib/workspace/activation/worktree-activation', () => ({
  activateAndRevealWorktree: launchMocks.activateAndRevealWorktree,
  activateAndRevealFolderWorkspaceWithOutcome:
    launchMocks.activateAndRevealFolderWorkspaceWithOutcome
}))

vi.mock('@/runtime/agent-launch-settings/agent-launch-settings-transport', () => ({
  subscribeHostAgentLaunchSettings: () => () => {},
  readHostAgentLaunchDefaults: (owner: AgentLaunchSettingsOwner) =>
    launchMocks.readHostAgentLaunchDefaults(owner)
}))

const { useAppStore } = await import('@/store/index')
const { openCurrentProjectChatSessionOrFallback, resolvePreferredChatAgent } =
  await import('./open-project-chat-session')

const initialState = useAppStore.getState()

function makeLocalRepo(id = 'repo-1'): Repo {
  return {
    id,
    path: `/tmp/${id}`,
    displayName: 'manta',
    badgeColor: '#000',
    addedAt: 0
  }
}

function makeWorktree(overrides: Partial<Worktree> = {}): Worktree {
  return {
    id: 'repo-1::/tmp/repo-1',
    repoId: 'repo-1',
    path: '/tmp/repo-1',
    head: 'abc',
    branch: 'refs/heads/main',
    isBare: false,
    isMainWorktree: true,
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

function makeFolderWorkspace(id = 'fw-1'): FolderWorkspace {
  return {
    id,
    projectGroupId: 'pg-1',
    name: 'folder-1',
    folderPath: '/tmp/folder-1',
    linkedTask: null,
    comment: '',
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 0,
    createdAt: 0,
    updatedAt: 0
  }
}

describe('open-project-chat-session preferred agent resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAppStore.setState({
      ...initialState,
      settings: {
        ...getDefaultSettings('/tmp'),
        defaultTuiAgent: 'antigravity',
        disabledTuiAgents: []
      },
      detectedAgentIds: ['claude', 'antigravity'],
      localDetectedAgentIdsByContext: {},
      remoteDetectedAgentIds: {},
      runtimeDetectedAgentIds: {},
      repos: [makeLocalRepo()],
      worktreesByRepo: { 'repo-1': [makeWorktree()] },
      folderWorkspaces: [],
      activeRepoId: 'repo-1',
      activeWorktreeId: 'repo-1::/tmp/repo-1',
      activeView: 'terminal'
    })
  })

  afterEach(() => {
    useAppStore.setState(initialState)
  })

  it('uses the configured defaultTuiAgent instead of falling back to claude', () => {
    expect(resolvePreferredChatAgent(useAppStore.getState(), 'repo-1::/tmp/repo-1')).toBe(
      'antigravity'
    )

    openCurrentProjectChatSessionOrFallback(vi.fn())

    expect(launchMocks.launchAgentInNewTabWithOutcome).toHaveBeenCalledWith(
      expect.objectContaining({
        agent: 'antigravity',
        worktreeId: 'repo-1::/tmp/repo-1'
      })
    )
  })

  it('auto-picks the first detected enabled agent when defaultTuiAgent is null or blank', () => {
    useAppStore.setState({
      settings: {
        ...getDefaultSettings('/tmp'),
        defaultTuiAgent: null,
        disabledTuiAgents: []
      },
      detectedAgentIds: ['antigravity']
    })

    expect(resolvePreferredChatAgent(useAppStore.getState(), 'repo-1::/tmp/repo-1')).toBe(
      'antigravity'
    )

    useAppStore.setState({
      settings: {
        ...getDefaultSettings('/tmp'),
        defaultTuiAgent: 'blank',
        disabledTuiAgents: ['claude']
      }
    })
    useAppStore.setState({
      detectedAgentIds: ['claude', 'gemini']
    })

    expect(resolvePreferredChatAgent(useAppStore.getState(), 'repo-1::/tmp/repo-1')).toBe('gemini')
  })

  it('uses the configured defaultTuiAgent even before local agent detection finishes', () => {
    useAppStore.setState({
      detectedAgentIds: null
    })

    openCurrentProjectChatSessionOrFallback(vi.fn())

    expect(launchMocks.launchAgentInNewTabWithOutcome).toHaveBeenCalledWith(
      expect.objectContaining({
        agent: 'antigravity',
        worktreeId: 'repo-1::/tmp/repo-1'
      })
    )
  })

  it('uses the configured defaultTuiAgent for folder workspaces', () => {
    const folder = makeFolderWorkspace()
    useAppStore.setState({
      folderWorkspaces: [folder],
      activeWorktreeId: `folder:${folder.id}`
    })

    openCurrentProjectChatSessionOrFallback(vi.fn())

    expect(launchMocks.launchAgentInNewTabWithOutcome).toHaveBeenCalledWith(
      expect.objectContaining({
        agent: 'antigravity',
        worktreeId: `folder:${folder.id}`
      })
    )
  })

  it('honors a remote runtime host defaultTuiAgent instead of local desktop settings', async () => {
    const envId = 'env-macpro'
    const remoteHostId = `runtime:${envId}` as const
    const remoteRepo: Repo = {
      ...makeLocalRepo('repo-remote'),
      executionHostId: remoteHostId
    }
    const remoteWorktree = makeWorktree({
      id: 'repo-remote::/Users/wukong/manta',
      repoId: 'repo-remote',
      hostId: remoteHostId,
      runtimeOwnerEnvironmentId: envId
    })

    let resolveHostDefaults!: (value: {
      settings: { defaultTuiAgent: TuiAgent; disabledTuiAgents: TuiAgent[] }
      structuredKnown: boolean
    }) => void
    launchMocks.readHostAgentLaunchDefaults.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveHostDefaults = resolve
        })
    )

    useAppStore.setState({
      settings: {
        ...getDefaultSettings('/tmp'),
        defaultTuiAgent: 'claude',
        disabledTuiAgents: []
      },
      repos: [remoteRepo],
      worktreesByRepo: { 'repo-remote': [remoteWorktree] },
      activeRepoId: 'repo-remote',
      activeWorktreeId: remoteWorktree.id,
      runtimeEnvironments: [
        {
          id: envId,
          name: '空MacPro',
          createdAt: 0,
          updatedAt: 0,
          lastUsedAt: null,
          runtimeId: null,
          endpoints: [],
          preferredEndpointId: ''
        }
      ],
      runtimeDetectedAgentIds: {
        [envId]: ['claude', 'antigravity']
      },
      ensureRuntimeDetectedAgents: vi.fn().mockResolvedValue(['claude', 'antigravity'])
    })

    openCurrentProjectChatSessionOrFallback(vi.fn())

    expect(launchMocks.launchAgentInNewTabWithOutcome).not.toHaveBeenCalled()

    resolveHostDefaults({
      settings: { defaultTuiAgent: 'antigravity', disabledTuiAgents: [] },
      structuredKnown: false
    })

    await vi.waitFor(() => {
      expect(launchMocks.launchAgentInNewTabWithOutcome).toHaveBeenCalledWith(
        expect.objectContaining({
          agent: 'antigravity',
          worktreeId: remoteWorktree.id
        })
      )
    })
  })
})
