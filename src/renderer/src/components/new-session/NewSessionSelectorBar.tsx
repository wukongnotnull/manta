import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../shared/worktree/types'
import type { AddProjectMenuAction } from '@/components/sidebar/project-admission/dialog/add-repo-dialog-types'
import { NewSessionBranchPicker } from './NewSessionBranchPicker'
import { NewSessionHostPicker } from './NewSessionHostPicker'
import { NewSessionProjectPicker } from './NewSessionProjectPicker'
import { NewSessionWorktreePicker } from './NewSessionWorktreePicker'
import type {
  NewSessionHostOption,
  NewSessionProjectOption,
  NewSessionProjectSelection,
  NewSessionWorktreeMode
} from './new-session-selector-model'

export function NewSessionSelectorBar({
  hosts,
  selectedHostId,
  projects,
  selectedProjectOption,
  selectedProject,
  worktrees,
  repoHasNoCommits = false,
  targetWorktree,
  worktreeMode,
  baseBranch,
  projectLocked = false,
  connectingHostId = null,
  onSelectHost,
  onConnectHost,
  onAddRemoteHost,
  onSelectProject,
  onAddProjectAction,
  onSelectWorktreeMode,
  onSelectBaseBranch
}: {
  hosts: readonly NewSessionHostOption[]
  selectedHostId: ExecutionHostId
  projects: readonly NewSessionProjectOption[]
  selectedProjectOption: NewSessionProjectOption | null
  selectedProject: NewSessionProjectSelection | null
  worktrees: readonly Worktree[]
  repoHasNoCommits?: boolean
  targetWorktree: Worktree | null
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  projectLocked?: boolean
  connectingHostId?: ExecutionHostId | null
  onSelectHost: (hostId: ExecutionHostId) => void
  onConnectHost: (host: NewSessionHostOption) => void
  onAddRemoteHost: () => void
  onSelectProject: (project: NewSessionProjectSelection) => void
  onAddProjectAction: (action: AddProjectMenuAction) => void
  onSelectWorktreeMode: (mode: NewSessionWorktreeMode) => void
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element {
  const isGitProject = selectedProjectOption?.isGit ?? false
  const selectedRepo = selectedProjectOption?.repo ?? null

  return (
    <div
      data-new-session-selector-bar=""
      className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 px-1.5 pt-0.5 pb-1.5"
    >
      <NewSessionHostPicker
        hosts={hosts}
        selectedHostId={selectedHostId}
        locked={projectLocked}
        connectingHostId={connectingHostId}
        onSelectHost={onSelectHost}
        onConnectHost={onConnectHost}
        onAddRemoteHost={onAddRemoteHost}
      />
      <NewSessionProjectPicker
        projects={projects}
        selectedProject={selectedProject}
        locked={projectLocked}
        onSelectProject={onSelectProject}
        onAddProjectAction={onAddProjectAction}
      />
      {selectedProjectOption ? (
        <NewSessionWorktreePicker
          repo={selectedRepo}
          hostId={selectedHostId}
          isGitProject={isGitProject}
          repoHasNoCommits={repoHasNoCommits}
          worktrees={worktrees}
          worktreeMode={worktreeMode}
          baseBranch={baseBranch}
          onSelectMode={onSelectWorktreeMode}
          onSelectBaseBranch={onSelectBaseBranch}
        />
      ) : null}
      {isGitProject && selectedRepo ? (
        <NewSessionBranchPicker
          repo={selectedRepo}
          hostId={selectedHostId}
          worktrees={worktrees}
          targetWorktree={targetWorktree}
          worktreeMode={worktreeMode}
          baseBranch={baseBranch}
          onSelectBaseBranch={onSelectBaseBranch}
        />
      ) : null}
    </div>
  )
}
