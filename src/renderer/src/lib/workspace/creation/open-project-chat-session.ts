import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import {
  activateAndRevealFolderWorkspaceWithOutcome,
  activateAndRevealWorktree
} from '@/lib/workspace/activation/worktree-activation'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { orderAgentLaunchPickerAgents } from '../../../../../shared/agent-launch/picker/agent-launch-picker-rows'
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

export function resolvePreferredChatAgent(state: AppState): TuiAgent {
  const ordered = orderAgentLaunchPickerAgents(
    state.settings?.defaultTuiAgent,
    [],
    state.settings?.disabledTuiAgents
  )
  return ordered[0] ?? 'claude'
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
  const agent = resolvePreferredChatAgent(state)
  const surface = resolveEffectiveAgentSurface(state.settings)
  state.setActiveView('terminal')
  activateAndRevealWorktree(worktree.id, {
    providesInitialSurface: true,
    ...(executionHostId ? { executionHostId } : {})
  })
  void launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent,
    worktreeId: worktree.id,
    ...(executionHostId ? { selectedExecutionHostId: executionHostId } : {}),
    ...(surface === 'terminal'
      ? { requestedSurface: 'terminal' as const }
      : { preferredSurface: 'chat' as const })
  })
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
        const agent = resolvePreferredChatAgent(state)
        const surface = resolveEffectiveAgentSurface(state.settings)
        state.setActiveView('terminal')
        activateAndRevealFolderWorkspaceWithOutcome(parsed.folderWorkspaceId, {
          providesInitialSurface: true
        })
        void launchAgentInNewTabWithOutcome({
          requestId: createNonSecureContextUuid(),
          agent,
          worktreeId: activeWorktreeId,
          ...(surface === 'terminal'
            ? { requestedSurface: 'terminal' as const }
            : { preferredSurface: 'chat' as const })
        })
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
