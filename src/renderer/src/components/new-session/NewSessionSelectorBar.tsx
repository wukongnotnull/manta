import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  ComposerWorkspaceCompactPopover,
  ComposerWorkspacePopoverRows
} from '@/components/native-chat/composer/controls/ComposerWorkspaceCompactPopover'
import type { AddProjectMenuAction } from '@/components/sidebar/project-admission/dialog/add-repo-dialog-types'
import { useTranslate } from '@/i18n/use-translate'
import {
  resolveWorktreeBranchLabel,
  resolveWorktreeDisplayName
} from '@/lib/workspace/display/worktree-default-display-name'
import { translateHostDisplayLabel } from '@/runtime/hosts/display/execution-host-label'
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
  const t = useTranslate()
  const isGitProject = selectedProjectOption?.isGit ?? false
  const selectedRepo = selectedProjectOption?.repo ?? null
  const selectedHost = hosts.find((item) => item.hostId === selectedHostId) ?? hosts[0]
  const isRemoteHost = selectedHost ? !selectedHost.isLocal : false
  const hostLabel = selectedHost
    ? selectedHost.isLocal
      ? t('components.newSession.host.thisComputer', 'This computer')
      : translateHostDisplayLabel(selectedHost.entry, t)
    : t('components.newSession.host.thisComputer', 'This computer')
  const primaryLabel = selectedProjectOption?.displayName ?? hostLabel
  const branchLabel =
    isGitProject && selectedRepo
      ? worktreeMode.kind === 'new-worktree'
        ? baseBranch
        : targetWorktree
          ? resolveWorktreeBranchLabel(targetWorktree) || null
          : null
      : null
  const worktreeLabel =
    isGitProject && selectedRepo
      ? worktreeMode.kind === 'new-worktree'
        ? t('components.newSession.worktree.newWorktree', 'New worktree')
        : targetWorktree
          ? resolveWorktreeDisplayName(targetWorktree)
          : null
      : null
  const secondaryLabel = branchLabel ?? worktreeLabel
  const secondaryKind = branchLabel ? 'branch' : 'worktree'

  const renderHostPicker = (compactLabel?: boolean): React.JSX.Element => (
    <NewSessionHostPicker
      hosts={hosts}
      selectedHostId={selectedHostId}
      locked={projectLocked}
      connectingHostId={connectingHostId}
      labelClassName={
        compactLabel && !isRemoteHost ? 'hidden @[420px]/composer-workspace:inline' : undefined
      }
      onSelectHost={onSelectHost}
      onConnectHost={onConnectHost}
      onAddRemoteHost={onAddRemoteHost}
    />
  )
  const renderProjectPicker = (): React.JSX.Element => (
    <NewSessionProjectPicker
      projects={projects}
      selectedProject={selectedProject}
      locked={projectLocked}
      onSelectProject={onSelectProject}
      onAddProjectAction={onAddProjectAction}
    />
  )
  const renderWorktreePicker = (): React.JSX.Element | null =>
    selectedProjectOption ? (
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
    ) : null
  const renderBranchPicker = (): React.JSX.Element | null =>
    isGitProject && selectedRepo ? (
      <NewSessionBranchPicker
        repo={selectedRepo}
        hostId={selectedHostId}
        worktrees={worktrees}
        targetWorktree={targetWorktree}
        worktreeMode={worktreeMode}
        baseBranch={baseBranch}
        onSelectBaseBranch={onSelectBaseBranch}
      />
    ) : null

  return (
    <div
      data-new-session-selector-bar=""
      className="@container/composer-workspace min-w-0 px-1.5 pt-0.5 pb-1.5"
    >
      <div
        data-new-session-selector-compact=""
        className="flex min-w-0 items-center @[320px]/composer-workspace:hidden"
      >
        <ComposerWorkspaceCompactPopover
          isRemoteHost={isRemoteHost}
          primaryLabel={primaryLabel}
          secondaryLabel={secondaryLabel}
          secondaryKind={secondaryKind}
          ariaLabel={t(
            'components.native-chat.composerWorkspace.compactTriggerLabel',
            'Workspace context'
          )}
          tooltip={selectedProjectOption?.path ?? hostLabel}
          renderContent={() => (
            <ComposerWorkspacePopoverRows
              host={renderHostPicker(false)}
              folder={renderProjectPicker()}
              worktree={renderWorktreePicker()}
              branch={renderBranchPicker()}
            />
          )}
        />
      </div>

      <div
        data-new-session-selector-inline=""
        className="hidden min-w-0 flex-nowrap items-center gap-x-1 @[320px]/composer-workspace:flex"
      >
        {renderHostPicker(true)}
        {renderProjectPicker()}
        {renderWorktreePicker()}
        {renderBranchPicker()}
      </div>
    </div>
  )
}
