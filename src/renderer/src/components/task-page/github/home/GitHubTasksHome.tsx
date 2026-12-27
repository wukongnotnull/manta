import { useState } from 'react'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { useGitHubInbox } from './use-github-inbox'
import { GitHubInbox } from './GitHubInbox'
import { GitHubTypeSituation } from './GitHubTypeSituation'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { X, Plus, ArrowClockwise as RefreshCw } from '@phosphor-icons/react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import ProjectViewWrapper from '@/components/github-project/ProjectViewWrapper'
import { resolveNewIssueOpenSeed } from '@/components/task-page/task-page-new-issue-draft'
import { effectiveIssueSource } from '@/components/github/IssueSourceSelector'
import { useAppStore } from '@/store/index'

type TabId = 'inbox' | 'issues' | 'prs' | 'boards'

export function GitHubTasksHome({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const [tab, setTab] = useState<TabId>(model.githubMode === 'project' ? 'boards' : 'inbox')
  const inbox = useGitHubInbox(model, true)
  const inboxCount =
    inbox.data.review.length + inbox.data.authoring.length + inbox.data.assigned.length

  const selectTab = (next: TabId): void => {
    setTab(next)
    if (next === 'boards') {
      if (model.githubMode !== 'project') {
        model.setGithubMode('project')
        model.setTaskResumeState({ githubMode: 'project' })
      }
      return
    }
    if (next === 'issues' || next === 'prs') {
      if (model.githubMode !== 'items') {
        model.setGithubMode('items')
        model.setTaskResumeState({ githubMode: 'items' })
      }
      if (model.activeGithubTaskKind !== next) {
        model.handleSelectGithubTaskKind(next)
      }
    }
  }

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    {
      id: 'inbox',
      label: t('auto.components.TaskPage.tab.needsYou', 'Needs you'),
      badge: inboxCount
    },
    { id: 'issues', label: t('auto.components.TaskPage.tab.issues', 'Issues') },
    { id: 'prs', label: t('auto.components.TaskPage.tab.pullRequests', 'Pull requests') },
    ...(model.projectModeVisible
      ? [{ id: 'boards' as const, label: t('auto.components.TaskPage.tab.projects', 'Projects') }]
      : [])
  ]

  const openNewIssue = (): void => {
    const seed = resolveNewIssueOpenSeed({
      draft: useAppStore.getState().newIssueDraft,
      selectedRepoIds: model.selectedRepos.map((r) => r.id),
      issueSourceForRepo: (repoId) =>
        effectiveIssueSource(
          model.selectedRepos.find((r) => r.id === repoId)?.issueSourcePreference
        )
    })
    model.setNewIssueTitle(seed.title)
    model.setNewIssueBody(seed.body)
    model.setNewIssueLabels(seed.labels)
    model.setNewIssueAssignees(seed.assignees)
    model.setNewIssueRepoId(seed.repoId)
    model.setNewIssueOpen(true)
  }

  return (
    <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-8 pt-2 pb-10">
      <div className="mx-auto max-w-[1000px]">
        <div className="mt-0 mb-1 flex items-center gap-3">
          <h1 className="text-[26px] font-medium text-foreground">
            {t('worktreeJumpPalette.tasksHeader', 'Tasks')}
          </h1>
          <div className="flex-1" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-toolbar"
                aria-label={t('auto.components.TaskPage.ff53631e6f', 'Refresh GitHub work')}
                disabled={model.githubTasksBusy}
                onClick={() => {
                  inbox.refresh()
                  model.handleRefreshGithubTasks()
                }}
              >
                <RefreshCw className={cn('size-3.5', model.githubTasksBusy && 'animate-spin')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.components.TaskPage.ff53631e6f', 'Refresh GitHub work')}
            </TooltipContent>
          </Tooltip>
          <Button
            type="button"
            variant="default"
            size="sm"
            aria-label={t('auto.components.TaskPage.d3d0998b7d', 'New GitHub issue')}
            disabled={!model.newIssueTargetRepo}
            onClick={openNewIssue}
          >
            <Plus className="size-3.5" />
            {t('common.new', 'New')}
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-toolbar"
                aria-label={t('auto.components.TaskPage.4826fd1ad8', 'Close · Esc')}
                onClick={model.closeTaskPage}
              >
                <X className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.components.TaskPage.4826fd1ad8', 'Close · Esc')}
            </TooltipContent>
          </Tooltip>
        </div>

        <nav
          className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1"
          aria-label={t('auto.components.TaskPage.tab.aria', 'Task situations')}
        >
          {tabs.map((item) => (
            // oxlint-disable-next-line manta/shared-controls -- underline tab navigation with aria-current and a bottom indicator has no shared control.
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => selectTab(item.id)}
              className={cn(
                'relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-0 bg-transparent pt-1 pb-2 text-[13.5px] transition-colors',
                tab === item.id
                  ? 'font-medium text-foreground'
                  : 'text-muted-foreground hover:text-foreground/80'
              )}
            >
              {item.label}
              {item.badge != null && item.badge > 0 ? (
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {item.badge.toLocaleString(intlLocale)}
                </span>
              ) : null}
              {tab === item.id ? (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-foreground" />
              ) : null}
            </button>
          ))}
        </nav>

        {tab === 'inbox' ? (
          <GitHubInbox model={model} data={inbox.data} pending={inbox.pending} />
        ) : null}
        {tab === 'issues' ? <GitHubTypeSituation model={model} kind="issues" /> : null}
        {tab === 'prs' ? <GitHubTypeSituation model={model} kind="prs" /> : null}
        {tab === 'boards' ? (
          <div className="mt-1 flex min-h-[420px] flex-col overflow-hidden rounded-md border border-border/50 bg-muted/50 shadow-sm">
            <ProjectViewWrapper
              selectedRepoIds={model.repoSelection}
              sourceHostId={model.accountBackedTaskSourceHostId}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
