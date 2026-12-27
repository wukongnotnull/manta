import { useCallback } from 'react'
import { CaretDown as ChevronDown, GitBranch } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { WorkspaceBranchPicker } from '@/components/right-sidebar/source-control/branches/WorkspaceBranchPicker'
import { recordWorktreeBranchSwitchLanded } from '@/components/right-sidebar/source-control/branches/workspace-branch-switch-status'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

export function NativeChatComposerBranchPicker({
  worktreeId,
  worktreePath,
  hostId,
  repoId,
  branch,
  turnActive,
  textClassName,
  headerStyle = false,
  onCopyBranch,
  fallback
}: {
  worktreeId: string
  worktreePath: string
  hostId: ExecutionHostId
  repoId: string
  branch: string
  /** This chat's own turn; the picker names it instead of a generic agent. */
  turnActive: boolean
  textClassName?: string
  headerStyle?: boolean
  onCopyBranch: () => void
  /** Shown while the copy's owner is unresolved, so no git call can reach another host's copy. */
  fallback: React.ReactNode
}): React.JSX.Element | null {
  const t = useTranslate()
  // The same owner resolution as the status read, so both reach one copy.
  const target = useWorktreeGitOwnerTarget(worktreeId, hostId)
  const onLanded = useCallback(
    () => recordWorktreeBranchSwitchLanded(worktreeId, hostId, worktreePath),
    [worktreeId, hostId, worktreePath]
  )
  if (!target) {
    return <>{fallback}</>
  }
  return (
    <WorkspaceBranchPicker
      worktreeId={worktreeId}
      worktreePath={worktreePath}
      hostId={hostId}
      repoId={repoId}
      target={target}
      branch={branch}
      agentNotice={
        turnActive
          ? t(
              'components.native-chat.composerWorkspace.turnWorking',
              "Wait for this chat's turn to finish."
            )
          : undefined
      }
      refreshOnOpen
      side="top"
      onCopyBranch={onCopyBranch}
      onLanded={onLanded}
      trigger={
        <Button
          type="button"
          variant={headerStyle ? 'ghost-muted-disclosure' : 'ghost'}
          size="xs"
          className={
            headerStyle
              ? 'min-w-0 max-w-44 shrink justify-start'
              : 'min-w-0 max-w-full shrink justify-start'
          }
          title={branch}
          aria-label={t('sourceControl.branchPicker.switch', 'Switch branch: {{branch}}', {
            branch
          })}
        >
          <GitBranch className={headerStyle ? 'size-3.5 shrink-0' : 'size-3'} aria-hidden />
          <span className={headerStyle ? 'truncate font-mono' : `${textClassName ?? ''} font-mono`}>
            {branch}
          </span>
          {headerStyle ? <ChevronDown className="size-3 shrink-0 opacity-60" aria-hidden /> : null}
        </Button>
      }
    />
  )
}
