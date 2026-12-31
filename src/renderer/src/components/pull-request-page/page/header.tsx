import React from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  CaretLeft as ChevronLeft,
  Copy,
  ArrowSquareOut as ExternalLink,
  Kanban as FolderKanban,
  GitPullRequest as GitPullRequestClosed,
  ChatCenteredText as MessageSquareText,
  DotsThree as MoreHorizontal,
  Plus
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { GitHubUserAvatar } from '@/components/github/github-user-avatar'
import { parseGitHubItemRepository as parseOwnerRepoFromItemUrl } from '../../../../../shared/github/work-items/work-item-target'
import { formatRelativeTime, getStateLabel } from '@/components/github/work-item-state-presentation'
import { cn } from '@/lib/class-names'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { GitHubWorkItem } from '../../../../../shared/github/work-items/work-item-types'
import { TaskLabel } from '@/components/task-page/github/home/TaskLabel'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import type { PullRequestStateActions } from '../actions/pull-request-state-actions'

const branchChip =
  'min-w-0 truncate rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[12px] text-foreground'

export function PullRequestPageHeader({
  workItem,
  displayWorkItem,
  backLabel,
  onClose,
  onCopyLink,
  hasAttachedWorkspace,
  attachedWorkspaceLabel,
  localState,
  Icon,
  stateActions,
  onOpenOrUsePR,
  onUseWorkItem
}: {
  workItem: GitHubWorkItem
  displayWorkItem: GitHubWorkItem | null
  backLabel: string
  onClose: () => void
  onCopyLink: () => void
  hasAttachedWorkspace: boolean
  attachedWorkspaceLabel: string | null
  localState: GitHubWorkItem['state']
  Icon: React.ComponentType<{ className?: string }>
  stateActions: PullRequestStateActions
  onOpenOrUsePR: () => void
  onUseWorkItem: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const ownerRepo = parseOwnerRepoFromItemUrl(workItem.url)
  const headBranch = workItem.branchName
  const baseBranch = workItem.baseRefName
  const { additions, deletions } = displayWorkItem ?? workItem
  const stateBadgeItem = { ...workItem, state: localState }
  const workspaceLabel = hasAttachedWorkspace
    ? t('auto.components.PullRequestPage.c9e7094a7b', 'Resume workspace')
    : t('auto.components.TaskPage.inbox.start', 'Start')
  const workspaceActionLabel = hasAttachedWorkspace
    ? t('auto.components.PullRequestPage.a459866967', 'Resume workspace attached to PR')
    : t('auto.components.PullRequestPage.25690a3855', 'Start workspace from PR')
  const canReview =
    (localState === 'open' || localState === 'draft') && /^https?:\/\//i.test(workItem.url)
  const reviewUrl = `${workItem.url.replace(/\/$/, '')}/files`
  const reviewOnGitHubLabel = t(
    'auto.components.PullRequestPage.reviewOnGitHub',
    'Review on GitHub'
  )
  const canClose = localState !== 'closed' && stateActions.canMutateState

  return (
    <div className="flex-none border-b border-border/60">
      <div className="flex h-11 min-w-0 items-center gap-2 px-6 text-[13px] text-muted-foreground">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost-muted"
              size="sm"
              className="-ml-1"
              onClick={onClose}
              aria-label={backLabel}
            >
              <ChevronLeft className="size-3" />
              {backLabel}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {backLabel}
          </TooltipContent>
        </Tooltip>
        <span className="min-w-0 flex-1" />
        {/* Why: Orca cannot submit a review yet, so this opens the PR's review on GitHub. */}
        {canReview ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="toolbar"
                onClick={(event) => openAppHttpLink(reviewUrl, { event, destination: 'system' })}
                aria-label={reviewOnGitHubLabel}
              >
                <MessageSquareText className="size-3.5" />
                <span className="@max-lg:hidden">
                  {t('auto.components.PullRequestPage.review', 'Review')}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {reviewOnGitHubLabel}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-toolbar"
              className="-mr-1.5"
              aria-label={t('auto.components.PullRequestPage.moreActions', 'More actions')}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {hasAttachedWorkspace ? (
              <DropdownMenuItem onSelect={onUseWorkItem}>
                <Plus className="size-4" />
                {t('auto.components.PullRequestPage.1a2570e18e', 'Start new workspace')}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onSelect={onCopyLink}>
              <Copy className="size-4" />
              {t('auto.components.PullRequestPage.347034903a', 'Copy GitHub link')}
            </DropdownMenuItem>
            {canClose ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={stateActions.statePending}
                  onSelect={() => stateActions.changeState('closed')}
                >
                  <GitPullRequestClosed className="size-4" />
                  {t('auto.components.PullRequestPage.96d013ed28', 'Close pull request')}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 px-6 text-[12px] text-muted-foreground">
        <GitPullRequestClosed className="size-3" />
        {t('auto.components.GitHubItemDialog.a2495e4784', 'Pull request')} ·{' '}
        {ownerRepo && (
          <span className="font-mono text-[11.5px]">
            {ownerRepo.owner}/{ownerRepo.repo}
          </span>
        )}
        <span className="font-mono">#{workItem.number}</span> ·{' '}
        <span
          className={cn(
            'inline-flex items-center gap-1',
            localState === 'open' && 'text-status-success'
          )}
        >
          {localState === 'open' ? (
            <span className="size-1.5 rounded-full bg-current" />
          ) : (
            <Icon className="size-3" />
          )}
          {getStateLabel(stateBadgeItem, t)}
        </span>
      </div>
      <h1
        className="line-clamp-2 break-words px-6 mt-2.5 tracking-[-0.01em] font-prose text-[22px] font-semibold leading-snug text-foreground"
        title={workItem.title}
      >
        {localState === 'draft' && (
          <span className="text-muted-foreground">
            {t('auto.components.TaskPage.inbox.draft', '[Draft]')}{' '}
          </span>
        )}
        {workItem.title}
      </h1>
      <div className="flex h-[34px] min-w-0 items-center gap-2.5 overflow-hidden whitespace-nowrap px-6 text-[12px] text-muted-foreground">
        <span className="flex min-w-0 shrink-[3] items-center gap-1.5 @max-lg:hidden">
          {workItem.author ? (
            <GitHubUserAvatar
              login={workItem.author}
              avatarUrl={displayWorkItem?.authorAvatarUrl ?? workItem.authorAvatarUrl}
              className="size-4"
            />
          ) : null}
          <span className="truncate font-medium text-foreground">
            {workItem.author ?? t('auto.components.PullRequestPage.77d9388fb0', 'unknown')}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          {baseBranch ? (
            <span className={cn(branchChip, 'max-w-[40%] shrink-0')} title={baseBranch}>
              {baseBranch}
            </span>
          ) : (
            <span className="italic">
              {t('auto.components.PullRequestPage.c44b70352b', 'base branch')}
            </span>
          )}
          <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground/70" />
          {headBranch ? (
            <span className={branchChip} title={headBranch}>
              {headBranch}
            </span>
          ) : (
            <span className="italic">
              {t('auto.components.PullRequestPage.00b7b82329', 'head branch')}
            </span>
          )}
        </span>
        <span className="@container/totals min-w-0 flex-1">
          <span className="hidden gap-1 font-medium tabular-nums @min-[30ch]/totals:inline-flex">
            {typeof additions === 'number' && (
              <span className="text-[color:var(--git-decoration-added)]">
                <span aria-hidden="true">+{additions.toLocaleString(intlLocale)}</span>
                <span className="sr-only">
                  {t(
                    'auto.components.right.sidebar.source.control.branch.line.total.chip.8a9b97b666',
                    '{{value0}} lines added',
                    { value0: additions }
                  )}
                </span>
              </span>
            )}
            {typeof deletions === 'number' && (
              <span className="text-[color:var(--git-decoration-deleted)]">
                <span aria-hidden="true">-{deletions.toLocaleString(intlLocale)}</span>
                <span className="sr-only">
                  {t(
                    'auto.components.right.sidebar.source.control.branch.line.total.chip.52c366d88d',
                    '{{value0}} lines deleted',
                    { value0: deletions }
                  )}
                </span>
              </span>
            )}
          </span>
        </span>
        {attachedWorkspaceLabel ? (
          <span className="inline-flex min-w-0 shrink-[4] items-center gap-1.5 @max-2xl:hidden">
            <FolderKanban className="size-3.5 shrink-0" />
            <span className="truncate">{attachedWorkspaceLabel}</span>
          </span>
        ) : null}
        <span className="shrink-0 @max-lg:hidden">
          {formatRelativeTime(workItem.updatedAt, intlLocale)}
        </span>
      </div>
      {workItem.labels.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-6 pb-2">
          {workItem.labels.map((label) => (
            <TaskLabel key={label} label={label} color={workItem.labelColors?.[label]} />
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 px-6 pt-2 pb-4">
        <Button size="sm" aria-label={workspaceActionLabel} onClick={onOpenOrUsePR}>
          {workspaceLabel}
          <ArrowUpRight className="size-[11px]" />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={(event) => openAppHttpLink(workItem.url, { event })}
        >
          {t('auto.components.PullRequestPage.8ecda455a0', 'Open on GitHub')}
          <ExternalLink className="size-[11px]" />
        </Button>
      </div>
    </div>
  )
}
