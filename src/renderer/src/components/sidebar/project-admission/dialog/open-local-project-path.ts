import { isGitRepoKind } from '../../../../../../shared/repository/repo-kind'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { AddRepoExistingWorkspaceSource } from '../../../../../../shared/telemetry/schemas/telemetry-property-schemas'
import type { RepoSlice } from '@/store/repos/repo-state'
import type { WorktreeFetchOptions } from '@/store/slices/worktrees/listing/worktree-fetch-options'
import { worktreeRefreshOptions } from '../host-selection/add-repo-runtime-owner'
import { addRepoBusyLabels } from './add-repo-busy-labels'
import type { LocalPathAddMode, LocalPathAddResult } from './add-repo-local-path-batch'

export async function openLocalProjectPath({
  path,
  source,
  mode,
  isNonGitFolder,
  isCurrentGen,
  activeRuntimeEnvironmentId,
  addRepoPath,
  addNonGitFolder,
  fetchWorktrees,
  onGitRepoReady,
  onFolderReady,
  setAddProjectBusyLabel,
  closeModal
}: {
  path: string
  source: AddRepoExistingWorkspaceSource
  mode: LocalPathAddMode
  isNonGitFolder: boolean
  isCurrentGen: () => boolean
  activeRuntimeEnvironmentId: string | null | undefined
  addRepoPath: RepoSlice['addRepoPath']
  addNonGitFolder: RepoSlice['addNonGitFolder']
  fetchWorktrees: (repoId: string, options?: WorktreeFetchOptions) => Promise<unknown>
  onGitRepoReady: (
    repoId: string,
    source: AddRepoExistingWorkspaceSource,
    executionHostId?: ExecutionHostId
  ) => Promise<void>
  onFolderReady?: (repoId: string) => Promise<void>
  setAddProjectBusyLabel: (label: string | null) => void
  closeModal: () => void
}): Promise<LocalPathAddResult> {
  const runtimeEnvironmentId = activeRuntimeEnvironmentId ?? null
  const ownerOptions = worktreeRefreshOptions(runtimeEnvironmentId)
  if (isNonGitFolder) {
    setAddProjectBusyLabel(addRepoBusyLabels.openingFolder())
    if (mode === 'batch' || onFolderReady) {
      const repo = await addRepoPath(path, 'folder', { runtimeEnvironmentId })
      if (!isCurrentGen()) {
        return { status: 'cancelled' }
      }
      if (!repo) {
        return { status: 'failed' }
      }
      await fetchWorktrees(repo.id, ownerOptions)
      if (!isCurrentGen()) {
        return { status: 'cancelled' }
      }
      if (mode === 'single' && onFolderReady) {
        await onFolderReady(repo.id)
      }
      return { status: 'completed', repo }
    }
    const repo = await addNonGitFolder(path, { runtimeEnvironmentId })
    if (!isCurrentGen()) {
      return { status: 'cancelled' }
    }
    if (!repo) {
      return { status: 'failed' }
    }
    closeModal()
    return { status: 'completed', repo }
  }

  setAddProjectBusyLabel(addRepoBusyLabels.openingProject())
  const repo = await addRepoPath(path, undefined, { runtimeEnvironmentId })
  if (!isCurrentGen()) {
    return { status: 'cancelled' }
  }
  if (!repo) {
    return { status: 'failed' }
  }
  if (isGitRepoKind(repo)) {
    // Why: a transient non-authoritative refresh must not strand a persisted repo.
    await fetchWorktrees(repo.id, ownerOptions)
    if (!isCurrentGen()) {
      return { status: 'cancelled' }
    }
    if (mode === 'batch') {
      return { status: 'completed', repo }
    }
    await onGitRepoReady(repo.id, source, ownerOptions.executionHostId)
  } else if (mode === 'single' && onFolderReady) {
    await onFolderReady(repo.id)
  } else {
    // Folder projects activate their synthetic root through the add flow instead of Git checkout completion.
    closeModal()
  }
  return { status: 'completed', repo }
}
