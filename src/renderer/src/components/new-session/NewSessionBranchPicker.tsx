import { useCallback, useState } from 'react'
import { CaretDown as ChevronDown, GitBranch } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { branchRefLabel } from '../../../../shared/git/refs/branch-ref-label'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import { getWorktreeGitIdentityDisplay } from '../../../../shared/worktree/row-display/git-identity-display'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { WorkspaceBranchPicker } from '@/components/right-sidebar/source-control/branches/WorkspaceBranchPicker'
import { recordWorktreeBranchSwitchLanded } from '@/components/right-sidebar/source-control/branches/workspace-branch-switch-status'
import type { NewSessionWorktreeMode } from './new-session-selector-types'
import {
  NewWorktreeBaseBranchListbox,
  useNewWorktreeBaseBranchOptions
} from './NewWorktreeBaseBranchOptions'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

const TRIGGER_LAYOUT_CLASS = 'min-w-0 max-w-44 shrink justify-start'

export function NewWorktreeBaseBranchPicker({
  repo,
  hostId,
  worktrees,
  baseBranch,
  onSelectBaseBranch
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  baseBranch: string | null
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const branches = useNewWorktreeBaseBranchOptions({ repo, hostId, worktrees, baseBranch, open })
  const { query, setQuery, options, currentRef } = branches

  const displayLabel = currentRef
    ? branchRefLabel(currentRef)
    : t('components.newSession.branch.select', 'Select branch')
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    open,
    query,
    optionCount: options.length
  })

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setQuery('')
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{displayLabel}</span>
          <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        tone="menu"
        align="start"
        side="top"
        sideOffset={8}
        wheelScroll
        className="w-64 max-w-[calc(100vw-24px)]"
      >
        <div ref={containerRef} onKeyDown={onKeyDown} onPointerMove={onPointerMove} className="p-1">
          <NewWorktreeBaseBranchListbox
            branches={branches}
            onSelect={(ref) => {
              onSelectBaseBranch(ref)
              setOpen(false)
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

function LiveCheckoutBranchPicker({
  worktree,
  hostId,
  repoId
}: {
  worktree: Worktree
  hostId: ExecutionHostId
  repoId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const target = useWorktreeGitOwnerTarget(worktree.id, hostId)
  const identity = getWorktreeGitIdentityDisplay({
    branch: worktree.branch,
    head: worktree.head
  })
  const isDirectSsh = parseExecutionHostId(hostId)?.kind === 'ssh'

  const copyValue = useCallback(
    async (value: string | undefined): Promise<void> => {
      if (!value) {
        return
      }
      try {
        await window.api.ui.writeClipboardText(value)
        toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
      } catch {
        toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
      }
    },
    [t]
  )

  const onLanded = useCallback(
    () => recordWorktreeBranchSwitchLanded(worktree.id, hostId, worktree.path),
    [hostId, worktree.id, worktree.path]
  )

  if (!identity) {
    return null
  }

  const branchLabel =
    identity.kind === 'branch'
      ? identity.branchName
      : t(
          'components.native-chat.composerWorkspace.detachedCommit',
          'Commit {{head}} (not a branch)',
          {
            head: identity.shortHead
          }
        )

  const readOnlyTrigger = (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
          onClick={() =>
            void copyValue(identity.kind === 'branch' ? identity.branchName : worktree.head)
          }
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{branchLabel}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {isDirectSsh
          ? t(
              'components.newSession.branch.directSshReadOnly',
              'Direct SSH does not support in-place branch switching; click to copy'
            )
          : identity.kind === 'detached'
            ? identity.tooltip
            : branchLabel}
      </TooltipContent>
    </Tooltip>
  )

  if (identity.kind !== 'branch' || isDirectSsh || !target) {
    return readOnlyTrigger
  }

  return (
    <WorkspaceBranchPicker
      worktreeId={worktree.id}
      worktreePath={worktree.path}
      hostId={hostId}
      repoId={repoId}
      target={target}
      branch={identity.branchName}
      refreshOnOpen
      side="top"
      onCopyBranch={() => void copyValue(identity.branchName)}
      onLanded={onLanded}
      trigger={
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
          title={identity.branchName}
          aria-label={t('sourceControl.branchPicker.switch', 'Switch branch: {{branch}}', {
            branch: identity.branchName
          })}
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{identity.branchName}</span>
          <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
        </Button>
      }
    />
  )
}

export function NewSessionBranchPicker({
  repo,
  hostId,
  worktrees,
  targetWorktree,
  worktreeMode,
  baseBranch,
  onSelectBaseBranch
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  targetWorktree: Worktree | null
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element | null {
  if (worktreeMode.kind === 'new-worktree') {
    return (
      <NewWorktreeBaseBranchPicker
        repo={repo}
        hostId={hostId}
        worktrees={worktrees}
        baseBranch={baseBranch}
        onSelectBaseBranch={onSelectBaseBranch}
      />
    )
  }
  if (!targetWorktree) {
    return null
  }
  return <LiveCheckoutBranchPicker worktree={targetWorktree} hostId={hostId} repoId={repo.id} />
}
