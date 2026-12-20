import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreEntry, useAppStoreFields } from '@/store/use-app-store-keys'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { useShallow } from '@/store/shallow'
import { useCurrentWindowProjectClaim } from '@/lib/workspace/ownership/window-ownership-client'
import { buildExecutionHostRegistry } from '../../../../shared/execution-host/execution-host-registry'
import { getHostDisplayLabelOverrides } from '../../../../shared/execution-host/host-setting-overrides'
import { useRuntimeStatusByEnvironmentId } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { buildNativeChatWorktreeMenuItems } from '@/components/native-chat/composer/controls/native-chat-worktree-menu-items'
import {
  buildNewSessionHostOptions,
  buildNewSessionProjectOptionsForHost,
  projectSelectionsEqual,
  type NewSessionHostOption,
  type NewSessionProjectSelection,
  type NewSessionWorktreeMode
} from './new-session-selector-model'
import {
  ensureNewSessionDraftInitialized,
  setNewSessionDraftBaseBranch,
  setNewSessionDraftHost,
  setNewSessionDraftProject,
  setNewSessionDraftWorktreeMode,
  useNewSessionDraftSelection
} from './new-session-draft-store'
import { connectNewSessionHost } from './connect-new-session-host'
import { useRepoHasNoCommits } from './use-repo-has-no-commits'

async function runHostConnection(
  host: NewSessionHostOption,
  setConnectingHostId: (
    next: ExecutionHostId | null | ((current: ExecutionHostId | null) => ExecutionHostId | null)
  ) => void
): Promise<void> {
  if (!host.connectAction) {
    return
  }
  setConnectingHostId(host.hostId)
  try {
    await connectNewSessionHost(host)
  } finally {
    setConnectingHostId((current) => (current === host.hostId ? null : current))
  }
}

export function useNewSessionViewState() {
  const [connectingHostId, setConnectingHostId] = useState<ExecutionHostId | null>(null)
  const projectClaim = useCurrentWindowProjectClaim()
  const runtimeStatusByEnvironmentId = useRuntimeStatusByEnvironmentId()
  const {
    repos,
    settings,
    sshTargetLabels,
    sshConnectionStates,
    runtimeEnvironments,
    folderWorkspaces,
    projectGroups,
    activeWorktreeId,
    activeRepoId
  } = useAppStoreFields(
    [
      'repos',
      'settings',
      'sshTargetLabels',
      'sshConnectionStates',
      'runtimeEnvironments',
      'folderWorkspaces',
      'projectGroups',
      'activeWorktreeId',
      'activeRepoId'
    ],
    useShallow((s) => ({
      repos: s.repos,
      settings: s.settings,
      sshTargetLabels: s.sshTargetLabels,
      sshConnectionStates: s.sshConnectionStates,
      runtimeEnvironments: s.runtimeEnvironments,
      folderWorkspaces: selectFolderWorkspaces(s),
      projectGroups: s.projectGroups,
      activeWorktreeId: s.activeWorktreeId,
      activeRepoId: s.activeRepoId
    }))
  )

  const hostRegistry = useMemo(
    () =>
      buildExecutionHostRegistry({
        repos,
        settings,
        hostSource: 'configured-only',
        sshTargetLabels,
        sshConnectionStates,
        runtimeEnvironments,
        runtimeStatusByEnvironmentId,
        hostLabelOverrides: getHostDisplayLabelOverrides(settings)
      }),
    [
      repos,
      runtimeEnvironments,
      runtimeStatusByEnvironmentId,
      settings,
      sshConnectionStates,
      sshTargetLabels
    ]
  )

  const selection = useNewSessionDraftSelection()
  const catalogBase = useMemo(
    () => ({ hosts: hostRegistry, repos, folderWorkspaces, projectGroups }),
    [folderWorkspaces, hostRegistry, projectGroups, repos]
  )
  const selectedRepoIdForStore =
    selection.project?.kind === 'repo' ? selection.project.repoId : null
  const selectedRepoWorktreesRaw = useAppStoreEntry('worktreesByRepo', selectedRepoIdForStore)
  const selectedRepoDetectedWorktrees = useAppStoreEntry(
    'detectedWorktreesByRepo',
    selectedRepoIdForStore
  )?.worktrees

  useEffect(() => {
    ensureNewSessionDraftInitialized({
      ...catalogBase,
      worktreesByRepo: selectWorktreesByRepo(useAppStore.getState()),
      activeWorktreeId,
      activeRepoId,
      lockedProjectRepoId: projectClaim?.repoId ?? null
    })
  }, [activeRepoId, activeWorktreeId, catalogBase, projectClaim?.repoId, selectedRepoWorktreesRaw])

  const hostOptions = useMemo(() => buildNewSessionHostOptions(hostRegistry), [hostRegistry])
  const selectedHost = useMemo(
    () => hostOptions.find((item) => item.hostId === selection.hostId) ?? hostOptions[0],
    [hostOptions, selection.hostId]
  )
  const hostConnected = selectedHost?.isConnected ?? true

  const projectOptions = useMemo(
    () => buildNewSessionProjectOptionsForHost(selection.hostId, catalogBase),
    [catalogBase, selection.hostId]
  )
  const selectedProjectOption = useMemo(
    () =>
      projectOptions.find((item) => projectSelectionsEqual(item.selection, selection.project)) ??
      null,
    [projectOptions, selection.project]
  )
  const selectedRepo = selectedProjectOption?.repo ?? null

  const repoWorktrees = useMemo(() => {
    if (!selectedRepo) {
      return []
    }
    return buildNativeChatWorktreeMenuItems(
      selectedRepoWorktreesRaw ?? [],
      selectedRepoDetectedWorktrees,
      selection.hostId
    ).map((item) => item.worktree)
  }, [selectedRepo, selectedRepoDetectedWorktrees, selectedRepoWorktreesRaw, selection.hostId])

  useEffect(() => {
    if (!selectedRepo || !hostConnected || repoWorktrees.length > 0) {
      return
    }
    void useAppStore
      .getState()
      .fetchWorktrees(selectedRepo.id, { executionHostId: selection.hostId })
  }, [hostConnected, repoWorktrees.length, selectedRepo, selection.hostId])

  const targetWorktree = useMemo(() => {
    if (!selectedRepo) {
      return null
    }
    const mode = selection.worktreeMode
    if (mode.kind === 'existing-worktree') {
      return (
        repoWorktrees.find((wt) => wt.id === mode.worktreeId) ??
        repoWorktrees.find((wt) => wt.isMainWorktree) ??
        repoWorktrees[0] ??
        null
      )
    }
    return repoWorktrees.find((wt) => wt.isMainWorktree) ?? repoWorktrees[0] ?? null
  }, [repoWorktrees, selectedRepo, selection.worktreeMode])

  const contextWorktreeId = useMemo(() => {
    if (!selectedProjectOption) {
      return undefined
    }
    if (selectedProjectOption.selection.kind === 'folder-workspace') {
      return folderWorkspaceKey(selectedProjectOption.selection.folderWorkspaceId)
    }
    return targetWorktree?.id
  }, [selectedProjectOption, targetWorktree?.id])

  const repoHasNoCommits = useRepoHasNoCommits({
    repoId: selectedRepo?.id,
    hostId: selection.hostId,
    isGitProject: selectedProjectOption?.isGit ?? false,
    worktrees: repoWorktrees,
    enabled: hostConnected
  })

  useEffect(() => {
    if (repoHasNoCommits && selection.worktreeMode.kind === 'new-worktree') {
      setNewSessionDraftWorktreeMode(
        { kind: 'local-checkout' },
        { isGitProject: selectedProjectOption?.isGit ?? false }
      )
    }
  }, [repoHasNoCommits, selectedProjectOption?.isGit, selection.worktreeMode.kind])

  const parsedHost = parseExecutionHostId(selection.hostId)
  const runtimeEnvironmentId = parsedHost?.kind === 'runtime' ? parsedHost.environmentId : null

  const handleSelectHost = useCallback(
    (nextHostId: ExecutionHostId): void => setNewSessionDraftHost(nextHostId, catalogBase),
    [catalogBase]
  )

  const handleConnectHost = useCallback(
    async (host: NewSessionHostOption): Promise<void> =>
      runHostConnection(host, setConnectingHostId),
    []
  )

  const handleSelectProject = useCallback(
    (project: NewSessionProjectSelection): void => setNewSessionDraftProject(project),
    []
  )

  const handleSelectWorktreeMode = useCallback(
    (mode: NewSessionWorktreeMode): void => {
      if (mode.kind === 'new-worktree' && repoHasNoCommits) {
        return
      }
      // Leave baseBranch unset until explicitly chosen so backend default-base & stale-ref fallback apply.
      setNewSessionDraftWorktreeMode(mode, {
        isGitProject: selectedProjectOption?.isGit ?? false,
        defaultBaseBranch: null
      })
    },
    [repoHasNoCommits, selectedProjectOption]
  )

  const handleSelectBaseBranch = useCallback(
    (branch: string): void => setNewSessionDraftBaseBranch(branch),
    []
  )

  return {
    projectLocked: Boolean(projectClaim),
    selection,
    hostOptions,
    hostConnected,
    connectingHostId,
    projectOptions,
    selectedProjectOption,
    repoWorktrees,
    repoHasNoCommits,
    targetWorktree,
    contextWorktreeId,
    runtimeEnvironmentId,
    handleSelectHost,
    handleConnectHost,
    handleSelectProject,
    handleSelectWorktreeMode,
    handleSelectBaseBranch
  }
}
