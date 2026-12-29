import { useSyncExternalStore } from 'react'
import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import {
  EMPTY_NEW_SESSION_DRAFT_SELECTION,
  reconcileNewSessionSelection,
  resolveInitialNewSessionSelection,
  selectNewSessionHost,
  selectNewSessionProject,
  selectNewSessionWorktreeMode,
  type NewSessionCatalogSnapshot,
  type NewSessionDraftSelection,
  type NewSessionLaunchSurface,
  type NewSessionProjectSelection,
  type NewSessionWorktreeMode
} from './new-session-selector-model'

export const NEW_SESSION_DRAFT_SCOPE_KEY = 'manta:new-session-draft'

let selectionState: NewSessionDraftSelection = EMPTY_NEW_SESSION_DRAFT_SELECTION
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function setSelectionState(next: NewSessionDraftSelection): void {
  if (Object.is(next, selectionState)) {
    return
  }
  selectionState = next
  emit()
}

export function readNewSessionDraftSelection(): NewSessionDraftSelection {
  return selectionState
}

export function subscribeNewSessionDraftSelection(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useNewSessionDraftSelection(): NewSessionDraftSelection {
  return useSyncExternalStore(
    subscribeNewSessionDraftSelection,
    readNewSessionDraftSelection,
    readNewSessionDraftSelection
  )
}

export function ensureNewSessionDraftInitialized(catalog: NewSessionCatalogSnapshot): void {
  if (!selectionState.initialized) {
    const initial = resolveInitialNewSessionSelection(catalog)
    setSelectionState(
      selectionState.launchSurface === initial.launchSurface
        ? initial
        : { ...initial, launchSurface: selectionState.launchSurface }
    )
    return
  }
  setSelectionState(reconcileNewSessionSelection(selectionState, catalog))
}

export function setNewSessionDraftHost(
  hostId: ExecutionHostId,
  catalog: Pick<NewSessionCatalogSnapshot, 'hosts' | 'repos' | 'folderWorkspaces' | 'projectGroups'>
): void {
  setSelectionState(selectNewSessionHost(selectionState, hostId, catalog))
}

export function setNewSessionDraftProject(project: NewSessionProjectSelection | null): void {
  setSelectionState(selectNewSessionProject(selectionState, project))
}

export function setNewSessionDraftWorktreeMode(
  mode: NewSessionWorktreeMode,
  options: { isGitProject: boolean; defaultBaseBranch?: string | null }
): void {
  setSelectionState(selectNewSessionWorktreeMode(selectionState, mode, options))
}

export function setNewSessionDraftBaseBranch(baseBranch: string | null): void {
  if (selectionState.baseBranch === baseBranch) {
    return
  }
  setSelectionState({ ...selectionState, baseBranch })
}

export function setNewSessionDraftLaunchSurface(launchSurface: NewSessionLaunchSurface): void {
  if (selectionState.launchSurface === launchSurface) {
    return
  }
  setSelectionState({ ...selectionState, launchSurface })
}

export function setNewSessionDraftAgentChoice(
  agent: TuiAgent,
  options?: Readonly<Record<string, string>>,
  modelLabel?: string
): void {
  setSelectionState({
    ...selectionState,
    agent,
    options: options ? { ...options } : {},
    modelLabel
  })
}

export function setNewSessionDraftOptionValue(optionId: string, value: string): void {
  if (selectionState.options[optionId] === value) {
    return
  }
  setSelectionState({
    ...selectionState,
    options: { ...selectionState.options, [optionId]: value },
    ...(optionId === 'model' ? { modelLabel: undefined } : {})
  })
}

export function seedNewSessionDraftForRepo(
  repo: Repo,
  launchSurface: NewSessionLaunchSurface = 'default'
): void {
  setSelectionState({
    ...selectionState,
    initialized: true,
    hostId: getRepoExecutionHostId(repo),
    project: { kind: 'repo', repoId: repo.id },
    worktreeMode: { kind: 'local-checkout' },
    baseBranch: null,
    launchSurface
  })
}

export function seedNewSessionDraftForWorktree(
  worktree: Worktree,
  repo?: Repo,
  launchSurface: NewSessionLaunchSurface = 'default'
): void {
  const hostId = worktree.hostId ?? (repo ? getRepoExecutionHostId(repo) : LOCAL_EXECUTION_HOST_ID)
  const isGit = repo ? isGitRepoKind(repo) : true
  setSelectionState({
    ...selectionState,
    initialized: true,
    hostId,
    project: { kind: 'repo', repoId: worktree.repoId },
    worktreeMode:
      !isGit || worktree.isMainWorktree
        ? { kind: 'local-checkout' }
        : { kind: 'existing-worktree', worktreeId: worktree.id },
    baseBranch: null,
    launchSurface
  })
}

export function resetNewSessionDraftSelection(): void {
  setSelectionState(EMPTY_NEW_SESSION_DRAFT_SELECTION)
}
