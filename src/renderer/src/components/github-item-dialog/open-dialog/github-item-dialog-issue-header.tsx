import React from 'react'
import {
  ArrowUpRight,
  Check,
  CaretDown as ChevronDown,
  CaretLeft as ChevronLeft,
  Circle as CircleDot,
  Copy,
  ArrowSquareOut as ExternalLink,
  Kanban as FolderKanban,
  Plus,
  ArrowClockwise as RefreshCw
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { parseGitHubItemRepository as parseOwnerRepoFromItemUrl } from '../../../../../shared/github/work-items/work-item-target'
import { formatRelativeTime } from '@/components/github/work-item-state-presentation'
import { TaskLabel } from '@/components/task-page/github/home/TaskLabel'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { GitHubWorkItem } from '../../../../../shared/github/work-items/work-item-types'
import { WorkItemIssueSourceIndicator } from './work-item-issue-source-indicator'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'

export function GitHubItemDialogIssueHeader({
  workItem,
  refreshTask,
  refreshing,
  canRefreshTask,
  refreshUnsupported,
  backLabel,
  onClose,
  linkCopied,
  setLinkCopyButtonRef,
  handleCopyWorkItemLink,
  issueAttachedWorkspace,
  handleOpenOrUseIssueWorkspace,
  onUse,
  localState,
  effectiveRepoId,
  repoPath,
  issueAttachedWorkspaceLabel
}: {
  refreshTask?: () => Promise<void>
  refreshing: boolean
  canRefreshTask: boolean
  refreshUnsupported: boolean
  workItem: GitHubWorkItem
  backLabel: string
  onClose: () => void
  linkCopied: boolean
  setLinkCopyButtonRef: (node: HTMLButtonElement | null) => void
  handleCopyWorkItemLink: () => Promise<void>
  issueAttachedWorkspace: object | null
  handleOpenOrUseIssueWorkspace: (item: GitHubWorkItem) => void
  onUse: (item: GitHubWorkItem) => void
  localState: GitHubWorkItem['state']
  effectiveRepoId: string | null
  repoPath: string | null
  issueAttachedWorkspaceLabel: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const ownerRepo = parseOwnerRepoFromItemUrl(workItem.url)
  return (
    <>
      <div className="flex-none px-6 pt-1">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="-ml-1 h-7 gap-1 px-1 text-[12.5px] text-muted-foreground hover:text-foreground"
            aria-label={backLabel}
          >
            <ChevronLeft className="size-3" />
            {backLabel}
          </Button>
          <div className="ml-auto flex items-center gap-1">
            {refreshTask ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* A disabled button gets no pointer events; the span keeps its reason reachable. */}
                  <span className="inline-flex">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={!canRefreshTask || refreshing}
                      onClick={() => void refreshTask()}
                      aria-label={t('auto.components.GitHubItemDialog.refreshTask', 'Refresh task')}
                    >
                      <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6}>
                  {refreshUnsupported
                    ? t(
                        'auto.components.GitHubItemDialog.refreshTaskUnsupported',
                        'Update Orca on this server to refresh tasks here.'
                      )
                    : t('auto.components.GitHubItemDialog.refreshTask', 'Refresh task')}
                </TooltipContent>
              </Tooltip>
            ) : null}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  ref={setLinkCopyButtonRef}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void handleCopyWorkItemLink()}
                  aria-label={t('auto.components.GitHubItemDialog.c43fe79ee0', 'Copy GitHub link')}
                >
                  {linkCopied ? (
                    <Check className="size-4 text-emerald-500" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                {linkCopied
                  ? t('auto.components.GitHubItemDialog.038b3d39b1', 'Copied')
                  : t('auto.components.GitHubItemDialog.c43fe79ee0', 'Copy GitHub link')}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="flex-none px-6 pt-1.5 pb-4">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-muted-foreground">
          <CircleDot className="size-3" />
          Issue ·{' '}
          {ownerRepo && (
            <span className="font-mono text-[11.5px]">
              {ownerRepo.owner}/{ownerRepo.repo}
            </span>
          )}
          <span className="font-mono">#{workItem.number}</span> ·{' '}
          {localState === 'closed' ? (
            <span className="inline-flex items-center gap-1">
              <Check className="size-[11px]" />
              {t('auto.components.GitHubItemDialog.ab050dffec', 'Closed')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-status-success">
              <span className="size-1.5 rounded-full bg-current" />
              {t('auto.components.GitHubItemDialog.dc1ca081a8', 'Open')}
            </span>
          )}
        </div>
        <div className="mt-2.5 flex flex-col items-start gap-2">
          <h1 className="min-w-0 flex-1 font-prose text-[22px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
            <span className="break-words">{workItem.title}</span>
          </h1>
          <div className="order-last mt-2 flex flex-wrap items-center gap-2">
            {issueAttachedWorkspace ? (
              <DropdownMenu modal={false}>
                <ButtonGroup>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleOpenOrUseIssueWorkspace(workItem)}
                    className="gap-1.5 whitespace-nowrap"
                    aria-label={t(
                      'auto.components.GitHubItemDialog.84855fedd0',
                      'Open workspace attached to issue'
                    )}
                  >
                    {t('auto.components.GitHubItemDialog.726db41722', 'Open workspace')}
                    <ArrowUpRight className="size-[11px]" />
                  </Button>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon-sm"
                      aria-label={t(
                        'auto.components.GitHubItemDialog.fe6ff12dc2',
                        'More issue workspace actions'
                      )}
                    >
                      <ChevronDown className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                </ButtonGroup>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onUse(workItem)}>
                    <Plus className="size-4" />
                    {t('auto.components.GitHubItemDialog.36182aa57f', 'Start new workspace')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => onUse(workItem)}
                className="gap-1.5 whitespace-nowrap"
                aria-label={t('auto.components.GitHubItemDialog.0ab4664a8b', 'Start workspace')}
              >
                {t('auto.components.TaskPage.inbox.start', 'Start')}
                <ArrowUpRight className="size-[11px]" />
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={(event) => openAppHttpLink(workItem.url, { event })}
            >
              {t('auto.components.GitHubItemDialog.3fdf777817', 'Open on GitHub')}
              <ExternalLink className="size-[11px]" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
            {workItem.author && <span>@{workItem.author}</span>}
            {workItem.createdAt && (
              <span>· {formatRelativeTime(workItem.createdAt, intlLocale)}</span>
            )}
            <span>
              {t(
                'auto.components.GitHubItemDialog.middotUpdatedRelativeTime',
                '· updated {{time}}',
                { time: formatRelativeTime(workItem.updatedAt, intlLocale) }
              )}
            </span>
            <WorkItemIssueSourceIndicator
              url={workItem.url}
              repoId={effectiveRepoId}
              repoPath={repoPath}
            />
            {issueAttachedWorkspaceLabel ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <FolderKanban className="size-3.5 shrink-0" />
                <span className="truncate">{issueAttachedWorkspaceLabel}</span>
              </span>
            ) : null}
          </div>
          {workItem.labels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {workItem.labels.map((label) => (
                <TaskLabel key={label} label={label} color={workItem.labelColors?.[label]} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
