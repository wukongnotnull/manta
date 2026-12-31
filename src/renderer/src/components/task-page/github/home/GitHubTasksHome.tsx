import { RailPageTitle } from '@/components/rail-page/RailPageTitle'
import { useState, useRef, useLayoutEffect } from 'react'
import { RepositoryFilters } from './RepositoryFilters'
import { TaskPageSourceBar } from '../../SourceBar'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { useGitHubInbox } from './use-github-inbox'
import { GitHubInbox } from './GitHubInbox'
import { useCommitQuery } from './use-commit-query'
import { GitHubTypeSituation } from './GitHubTypeSituation'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { RailPageMoreMenu } from '@/components/rail-page/RailPageHeader'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { X, Plus, ArrowClockwise as RefreshCw } from '@phosphor-icons/react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import ProjectViewWrapper from '@/components/github-project/ProjectViewWrapper'
import { resolveNewIssueOpenSeed } from '@/components/task-page/task-page-new-issue-draft'
import { effectiveIssueSource } from '@/components/github/IssueSourceSelector'
import { useAppStore } from '@/store/index'

import { useTaskOverview, type OverviewLoader, type TaskKind } from './use-task-overview'
import type { TaskView } from './task-rows'
type TabId = 'inbox' | 'issues' | 'prs' | 'boards'

export function useGitHubNavigation() {
  const [tab, setTab] = useState<TabId>('inbox')
  const searches = useRef<Partial<Record<TabId, string>>>({})
  const scopes = useRef<Partial<Record<TabId, ReadonlySet<string>>>>({})
  const offsets = useRef<Partial<Record<TabId, number>>>({})
  const [views, setViews] = useState<Partial<Record<TaskKind, TaskView>>>({})
  function remember(search: string, scope: ReadonlySet<string>) {
    if (tab === 'issues' || tab === 'prs') {
      searches.current[tab] = search
    }
    scopes.current[tab] = scope
  }
  return { views, setViews, tab, setTab, searches, scopes, offsets, remember }
}
export function GitHubTasksHome({
  model,
  navigation,
  loadOverview
}: {
  loadOverview?: OverviewLoader
  navigation: ReturnType<typeof useGitHubNavigation>
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const { tab, setTab, searches, scopes, offsets } = navigation
  const [refreshId, refreshOverview] = useState(0)
  const kind = tab === 'issues' || tab === 'prs' ? tab : null
  const overview = useTaskOverview(model, kind, refreshId, loadOverview)
  const scroller = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = scroller.current
    if (!node) {
      return
    }
    const saved = offsets.current
    node.scrollTop = saved[tab] ?? 0
    return () => {
      saved[tab] = node.scrollTop
    }
  }, [tab, offsets])
  const commit = useCommitQuery(model)
  const inbox = useGitHubInbox(model, true)
  const inboxCount =
    inbox.data.review.length + inbox.data.authoring.length + inbox.data.assigned.length

  const selectTab = (next: TabId): void => {
    if (next === tab) {
      return
    }
    navigation.remember(model.appliedTaskSearch, model.repoSelection)
    setTab(next)
    model.setRepoSelection(scopes.current[next] ?? model.resolvedInitialSelection)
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
      const previous = searches.current[next]
      if (previous !== undefined) {
        commit(previous)
      } else if (model.activeGithubTaskKind !== next) {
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

  const refresh = () => {
    refreshOverview((n) => n + 1)
    inbox.refresh()
    model.handleRefreshGithubTasks()
  }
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
    <div
      ref={scroller}
      className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-8 @max-[40rem]/rail-page:px-3 pt-2 pb-10"
    >
      <div className={cn('mx-auto', tab !== 'boards' && 'max-w-[1000px]')}>
        <div className="mt-0 mb-1 flex items-center gap-3 @max-[30rem]/rail-page:gap-1">
          <RailPageTitle>{t('worktreeJumpPalette.tasksHeader', 'Tasks')}</RailPageTitle>
          <TaskPageSourceBar model={model} />
          <div className="flex-1" />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-toolbar"
                aria-label={t('auto.components.TaskPage.ff53631e6f', 'Refresh GitHub work')}
                disabled={model.githubTasksBusy || inbox.pending}
                className="@max-[30rem]/rail-page:hidden"
                onClick={refresh}
              >
                <RefreshCw
                  className={cn(
                    'size-3.5',
                    (model.githubTasksBusy || inbox.pending) && 'animate-spin'
                  )}
                />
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
            <span className="@max-[30rem]/rail-page:hidden">{t('common.new', 'New')}</span>
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-toolbar"
                aria-label={t('auto.components.TaskPage.4826fd1ad8', 'Close · Esc')}
                className="@max-[30rem]/rail-page:hidden"
                onClick={model.closeTaskPage}
              >
                <X className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.components.TaskPage.4826fd1ad8', 'Close · Esc')}
            </TooltipContent>
          </Tooltip>
          <div className="@min-[30rem]/rail-page:hidden">
            <RailPageMoreMenu>
              <DropdownMenuItem
                disabled={model.githubTasksBusy || inbox.pending}
                onSelect={refresh}
              >
                <RefreshCw className="size-4" />
                {t('auto.components.TaskPage.ff53631e6f', 'Refresh GitHub work')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={model.closeTaskPage}>
                <X className="size-4" />
                {t('auto.components.TaskPage.1a06219d5c', 'Close tasks')}
              </DropdownMenuItem>
            </RailPageMoreMenu>
          </div>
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
                'relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-0 bg-transparent pt-1 pb-2 text-[13.5px] leading-normal transition-colors',
                tab === item.id
                  ? 'font-medium text-foreground'
                  : 'text-control-placeholder hover:text-muted-foreground'
              )}
            >
              {item.label}
              {item.badge != null && item.badge > 0 ? (
                <span className="rounded-full bg-card px-1.5 py-0.5 text-[11px] leading-normal text-control-placeholder tabular-nums">
                  {item.badge.toLocaleString(intlLocale)}
                </span>
              ) : null}
              {tab === item.id ? (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-foreground" />
              ) : null}
            </button>
          ))}
        </nav>

        {model.taskSourceAvailabilityNotice && (
          <p
            role="status"
            className="py-2 text-xs text-control-placeholder"
            title={model.taskSourceAvailabilityNotice.title}
          >
            {model.taskSourceAvailabilityNotice.label}
          </p>
        )}
        {tab === 'inbox' && model.selectedRepos.length === 0 ? (
          <div className="space-y-3 py-6">
            <p className="text-sm text-control-placeholder">
              {t(
                'auto.components.taskPageEmptyState.noProjectSourcesTitle',
                'No project sources selected'
              )}
            </p>
            <RepositoryFilters model={model} />
          </div>
        ) : tab === 'inbox' ? (
          <GitHubInbox
            model={model}
            failed={inbox.failed}
            data={inbox.data}
            pending={inbox.pending}
          />
        ) : null}
        {kind && (
          <GitHubTypeSituation
            key={kind}
            model={model}
            kind={kind}
            overview={overview}
            view={navigation.views[kind] ?? {}}
            update={(patch) =>
              navigation.setViews((old) => ({ ...old, [kind]: { ...old[kind], ...patch } }))
            }
          />
        )}
        {tab === 'boards' ? (
          <div className="mt-1 flex h-[75dvh] min-h-[420px] flex-col overflow-hidden">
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
