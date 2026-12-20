import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import {
  activateAndRevealFolderWorkspaceWithOutcome,
  activateAndRevealWorktree
} from '@/lib/workspace/activation/worktree-activation'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import {
  loadDetectedAgentsForWorktree,
  readDetectedAgentsForWorktree
} from '@/lib/agent-session/launch/inventory/agent-detection-target-inventory'
import { agentChoiceMayOpenAsChat } from '@/lib/agent-session/launch/inventory/host-chat-program'
import { worktreeLaunchWorkspace } from '@/lib/agent-session/launch/routing/agent-launch-route-input'
import type { AgentLaunchPreferences } from '@/runtime/agent-launch-settings/host-agent-launch-preferences-resource'
import {
  ensureAgentLaunchPreferences,
  readAgentLaunchPreferencesForWorktree,
  readAnsweredAgentLaunchPreferencesForWorkspace
} from '@/runtime/agent-launch-settings/use-host-agent-launch-preferences'
import { isTuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent-config'
import {
  isTuiAgentEnabled,
  pickTuiAgent
} from '../../../../../shared/agent-launch/catalog/tui-agent-selection'
import {
  AGENT_INSTALL_OFFER_AGENTS,
  listedAgentIds
} from '../../../../../shared/agent-launch/picker/agent-launch-picker-listing'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import {
  getRepoExecutionHostId,
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'

type ChatAgentPreferences = Pick<AgentLaunchPreferences, 'defaultTuiAgent' | 'disabledTuiAgents'>

function resolveChatAgentFromPreferences(
  state: AppState,
  preferences: ChatAgentPreferences,
  detected: readonly TuiAgent[] | null,
  worktreeId?: string
): TuiAgent | null {
  const preferred = preferences.defaultTuiAgent === 'blank' ? null : preferences.defaultTuiAgent
  const preferredSurface =
    resolveEffectiveAgentSurface(state.settings) === 'chat' ? 'chat' : undefined
  const workspace = worktreeId ? worktreeLaunchWorkspace(worktreeId) : undefined
  const chosenUsable = (agent: TuiAgent): boolean =>
    workspace !== undefined &&
    agentChoiceMayOpenAsChat(state, agent, workspace, detected, preferredSurface)
  return pickTuiAgent(preferred, detected ?? [], preferences.disabledTuiAgents, chosenUsable)
}

function resolveFallbackChatAgent(
  preferences: ChatAgentPreferences,
  detected: readonly TuiAgent[] | null
): TuiAgent {
  if (
    isTuiAgent(preferences.defaultTuiAgent) &&
    isTuiAgentEnabled(preferences.defaultTuiAgent, preferences.disabledTuiAgents)
  ) {
    return preferences.defaultTuiAgent
  }
  return (
    listedAgentIds({ detected, disabled: preferences.disabledTuiAgents })[0] ??
    listedAgentIds({
      detected: AGENT_INSTALL_OFFER_AGENTS,
      disabled: preferences.disabledTuiAgents
    })[0] ??
    'claude'
  )
}

function readReadyPreferredChatAgent(state: AppState, worktreeId: string): TuiAgent | null {
  const workspace = worktreeLaunchWorkspace(worktreeId)
  const preferences = readAnsweredAgentLaunchPreferencesForWorkspace(state, workspace)
  if (!preferences) {
    return null
  }
  const detected = readDetectedAgentsForWorktree(state, worktreeId)
  if (detected === null) {
    if (
      isTuiAgent(preferences.defaultTuiAgent) &&
      isTuiAgentEnabled(preferences.defaultTuiAgent, preferences.disabledTuiAgents)
    ) {
      return preferences.defaultTuiAgent
    }
    return null
  }
  return (
    resolveChatAgentFromPreferences(state, preferences, detected, worktreeId) ??
    resolveFallbackChatAgent(preferences, detected)
  )
}

async function resolvePreferredChatAgentForWorkspace(
  getState: () => AppState,
  worktreeId: string
): Promise<TuiAgent> {
  const workspace = worktreeLaunchWorkspace(worktreeId)
  const [preferences, detected] = await Promise.all([
    ensureAgentLaunchPreferences(getState(), workspace).catch(() =>
      readAgentLaunchPreferencesForWorktree(getState(), worktreeId)
    ),
    loadDetectedAgentsForWorktree(getState(), worktreeId).catch(() =>
      readDetectedAgentsForWorktree(getState(), worktreeId)
    )
  ])
  const latestState = getState()
  return (
    resolveChatAgentFromPreferences(latestState, preferences, detected, worktreeId) ??
    resolveFallbackChatAgent(preferences, detected)
  )
}

export function resolvePreferredChatAgent(state: AppState, worktreeId?: string): TuiAgent {
  const targetWorktreeId = worktreeId ?? state.activeWorktreeId ?? undefined
  const preferences: ChatAgentPreferences = targetWorktreeId
    ? readAgentLaunchPreferencesForWorktree(state, targetWorktreeId)
    : {
        defaultTuiAgent: state.settings?.defaultTuiAgent,
        disabledTuiAgents: state.settings?.disabledTuiAgents
      }
  const detected = targetWorktreeId
    ? readDetectedAgentsForWorktree(state, targetWorktreeId)
    : state.detectedAgentIds
  return (
    resolveChatAgentFromPreferences(state, preferences, detected, targetWorktreeId) ??
    resolveFallbackChatAgent(preferences, detected)
  )
}

function launchPreferredAgentInWorkspace(
  state: AppState,
  worktreeId: string,
  executionHostId?: ExecutionHostId
): void {
  const launch = (latestState: AppState, agent: TuiAgent): void => {
    const surface = resolveEffectiveAgentSurface(latestState.settings)
    void launchAgentInNewTabWithOutcome({
      requestId: createNonSecureContextUuid(),
      agent,
      worktreeId,
      ...(executionHostId ? { selectedExecutionHostId: executionHostId } : {}),
      ...(surface === 'terminal'
        ? { requestedSurface: 'terminal' as const }
        : { preferredSurface: 'chat' as const })
    })
  }

  const readyAgent = readReadyPreferredChatAgent(state, worktreeId)
  if (readyAgent) {
    launch(state, readyAgent)
    return
  }

  void resolvePreferredChatAgentForWorkspace(useAppStore.getState, worktreeId).then((agent) => {
    const latestState = useAppStore.getState()
    if (latestState.activeWorktreeId !== worktreeId) {
      return
    }
    launch(latestState, agent)
  })
}

function matchesExecutionHost(worktree: Worktree, executionHostId?: ExecutionHostId): boolean {
  if (!executionHostId) {
    return true
  }
  const parsed = parseExecutionHostId(executionHostId)
  if (parsed?.kind === 'runtime') {
    if (worktree.runtimeOwnerEnvironmentId) {
      return worktree.runtimeOwnerEnvironmentId === parsed.environmentId
    }
    return worktree.hostId === executionHostId
  }
  if (worktree.runtimeOwnerEnvironmentId) {
    return false
  }
  return worktree.hostId ? worktree.hostId === executionHostId : executionHostId === 'local'
}

function findPrimaryWorktreeForRepo(
  state: AppState,
  repoId: string,
  executionHostId?: ExecutionHostId
): Worktree | null {
  const candidates = (selectWorktreesByRepo(state)[repoId] ?? []).filter((wt) =>
    matchesExecutionHost(wt, executionHostId)
  )
  return candidates.find((wt) => wt.isMainWorktree) ?? candidates[0] ?? null
}

function launchSessionInWorktree(
  state: AppState,
  worktree: Worktree,
  executionHostId?: ExecutionHostId
): void {
  state.setActiveView('terminal')
  activateAndRevealWorktree(worktree.id, {
    providesInitialSurface: true,
    ...(executionHostId ? { executionHostId } : {})
  })
  launchPreferredAgentInWorkspace(useAppStore.getState(), worktree.id, executionHostId)
}

export function openProjectChatSessionForRepo(
  repo: Repo,
  options?: { pinHost?: boolean; fallbackToComposer?: () => void }
): void {
  const state = useAppStore.getState()
  const executionHostId = options?.pinHost ? getRepoExecutionHostId(repo) : undefined
  const primary = findPrimaryWorktreeForRepo(state, repo.id, executionHostId)
  if (primary) {
    launchSessionInWorktree(state, primary, executionHostId)
    return
  }

  void (async () => {
    try {
      await useAppStore
        .getState()
        .fetchWorktrees(repo.id, executionHostId ? { executionHostId } : undefined)
    } catch {
      // Fall back to composer modal when repo worktrees cannot be refreshed.
    }
    const nextState = useAppStore.getState()
    const refreshed = findPrimaryWorktreeForRepo(nextState, repo.id, executionHostId)
    if (refreshed) {
      launchSessionInWorktree(nextState, refreshed, executionHostId)
      return
    }
    options?.fallbackToComposer?.()
  })()
}

export function openCurrentProjectChatSessionOrFallback(fallbackToComposer: () => void): void {
  const state = useAppStore.getState()
  const activeWorktreeId = state.activeWorktreeId

  if (activeWorktreeId) {
    const parsed = parseWorkspaceKey(activeWorktreeId)
    if (parsed?.type === 'folder') {
      const folderExists = selectFolderWorkspaces(state).some(
        (fw) => fw.id === parsed.folderWorkspaceId
      )
      if (folderExists) {
        state.setActiveView('terminal')
        activateAndRevealFolderWorkspaceWithOutcome(parsed.folderWorkspaceId, {
          providesInitialSurface: true
        })
        launchPreferredAgentInWorkspace(useAppStore.getState(), activeWorktreeId)
        return
      }
    }

    const activeWorktree = findKnownWorktreeById(state, activeWorktreeId)
    if (activeWorktree?.repoId) {
      const repo = state.repos.find((candidate) => candidate.id === activeWorktree.repoId)
      if (repo) {
        openProjectChatSessionForRepo(repo, { fallbackToComposer })
        return
      }
    }
  }

  if (state.activeRepoId) {
    const activeRepo = state.repos.find((candidate) => candidate.id === state.activeRepoId)
    if (activeRepo) {
      openProjectChatSessionForRepo(activeRepo, { fallbackToComposer })
      return
    }
  }

  if (state.repos.length > 0 && state.repos[0]) {
    openProjectChatSessionForRepo(state.repos[0], { fallbackToComposer })
    return
  }

  fallbackToComposer()
}
