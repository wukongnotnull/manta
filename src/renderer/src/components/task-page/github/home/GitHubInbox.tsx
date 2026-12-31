import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import type { GitHubInboxData } from './use-github-inbox'
import {
  ChecksBadge,
  TaskRowShell,
  TaskSectionHead,
  formatRelativeTime
} from './github-tasks-shared'
import { useTranslate } from '@/i18n/use-translate'
import { Bell, GitPullRequest, Circle as CircleDot, User, Check, Plug } from '@phosphor-icons/react'

export function workItemRepoFullName(item: GitHubWorkItem): string {
  const match = item.url.match(/^[a-z]+:\/\/[^/]+\/([^/]+\/[^/]+)\//i)
  return match?.[1] ?? ''
}

function waitingDays(
  input: string,
  todayLabel: string,
  waitingLabel: (days: number) => string
): string {
  const d = new Date(input).getTime()
  if (!d) {
    return ''
  }
  const days = Math.floor((Date.now() - d) / 86400000)
  if (days < 1) {
    return todayLabel
  }
  return waitingLabel(days)
}

function InboxPrRow({
  pr,
  flavor,
  model
}: {
  pr: GitHubWorkItem
  flavor: 'review' | 'authoring'
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <TaskRowShell
      onOpen={() => model.openGitHubDetailPage(pr)}
      item={pr}
      model={model}
      startLabel={t('auto.components.TaskPage.inbox.start', 'Start')}
    >
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">
            #{pr.number}
          </span>
          <span className="truncate text-[13.5px] text-foreground">
            {pr.state === 'draft' ? (
              <span className="text-muted-foreground">
                {t('auto.components.TaskPage.inbox.draft', '[Draft]')}{' '}
              </span>
            ) : null}
            {pr.title}
          </span>
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground">
          {flavor === 'review' && pr.author ? <span>@{pr.author}</span> : null}
          <span className="max-w-full truncate font-mono text-[11px]">
            {workItemRepoFullName(pr)}
          </span>
          {flavor === 'review' ? (
            <span className="text-foreground/60">
              {waitingDays(
                pr.updatedAt,
                t('auto.components.TaskPage.inbox.updatedToday', 'Updated today'),
                (days) =>
                  t('auto.components.TaskPage.inbox.waitingDays', 'Waiting {{days}}d', { days })
              )}
            </span>
          ) : (
            <ChecksBadge status={pr.checksStatus} />
          )}
        </span>
      </span>
      <span className="shrink-0 @max-[36rem]/rail-page:hidden text-[11.5px] text-muted-foreground">
        {formatRelativeTime(pr.updatedAt)}
      </span>
    </TaskRowShell>
  )
}

function InboxAssignedRow({
  item,
  model
}: {
  item: GitHubWorkItem
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <TaskRowShell
      onOpen={() => model.openGitHubDetailPage(item)}
      item={item}
      model={model}
      startLabel={t('auto.components.TaskPage.inbox.start', 'Start')}
    >
      <span className="mt-0.5 shrink-0 self-start pt-0.5 text-muted-foreground">
        {item.type === 'pr' ? (
          <GitPullRequest className="size-3.5" />
        ) : (
          <CircleDot className="size-3.5" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">
            #{item.number}
          </span>
          <span className="truncate text-[13.5px] text-foreground">{item.title}</span>
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted-foreground">
          <span className="max-w-full truncate font-mono text-[11px]">
            {workItemRepoFullName(item)}
          </span>
          {item.labels.slice(0, 3).map((label) => (
            <span
              key={label}
              className="rounded-full border border-border/60 px-1.5 py-0.5 text-[10.5px]"
            >
              {label}
            </span>
          ))}
        </span>
      </span>
      <span className="shrink-0 @max-[36rem]/rail-page:hidden text-[11.5px] text-muted-foreground">
        {formatRelativeTime(item.updatedAt)}
      </span>
    </TaskRowShell>
  )
}

export function GitHubInbox({
  model,
  data,
  pending,
  failed
}: {
  model: TaskPageComposerActionsModel
  data: GitHubInboxData
  failed?: boolean
  pending: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const total = data.review.length + data.authoring.length + data.assigned.length
  if (!pending && !failed && total === 0) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-[13.5px] text-muted-foreground">
        <Check className="size-4 text-status-success" />
        {t('auto.components.TaskPage.inbox.allDone', 'Nothing needs your attention')}
      </div>
    )
  }
  return (
    <section aria-label={t('auto.components.TaskPage.inbox.needsYou', 'Needs you')}>
      {failed && (
        <p role="status" className="py-2 text-xs text-status-warning-text">
          {t('tasksUi.partial', 'Some tasks could not be loaded. Refresh to retry.')}
        </p>
      )}
      {data.review.length > 0 ? (
        <div>
          <TaskSectionHead
            icon={<Bell />}
            title={t('auto.components.TaskPage.inbox.reviewSection', 'Waiting for your review')}
            count={data.review.length}
          />
          <div className="flex flex-col">
            {data.review.map((pr) => (
              <InboxPrRow key={`${pr.repoId}:${pr.id}`} pr={pr} flavor="review" model={model} />
            ))}
          </div>
        </div>
      ) : null}
      {data.authoring.length > 0 ? (
        <div>
          <TaskSectionHead
            icon={<GitPullRequest />}
            title={t('auto.components.TaskPage.inbox.authoringSection', 'Your open pull requests')}
            count={data.authoring.length}
          />
          <div className="flex flex-col">
            {data.authoring.map((pr) => (
              <InboxPrRow key={`${pr.repoId}:${pr.id}`} pr={pr} flavor="authoring" model={model} />
            ))}
          </div>
        </div>
      ) : null}
      {data.assigned.length > 0 ? (
        <div>
          <TaskSectionHead
            icon={<User />}
            title={t('auto.components.TaskPage.inbox.assignedSection', 'Assigned to you')}
            count={data.assigned.length}
          />
          <div className="flex flex-col">
            {data.assigned.map((item) => (
              <InboxAssignedRow key={`${item.repoId}:${item.id}`} item={item} model={model} />
            ))}
          </div>
        </div>
      ) : null}
      {pending && total === 0 ? (
        <div className="flex flex-col gap-1 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="px-4 py-3">
              <div className="h-3.5 w-3/5 animate-pulse rounded bg-muted/70" />
              <div className="mt-1.5 h-3 w-2/5 animate-pulse rounded bg-muted/60" />
            </div>
          ))}
        </div>
      ) : null}
      {!model.jiraConnected && model.preferredVisibleTaskProviders?.includes('jira') && (
        <div className="mt-8 px-1">
          {/* oxlint-disable-next-line manta/shared-controls -- the quiet connect-sources footer action is a bespoke 12.5px hint row, not a shared button treatment. */}
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1.5 border-0 bg-transparent text-[12.5px] text-muted-foreground transition-colors hover:text-foreground/80"
            onClick={() => model.setJiraConnectOpen(true)}
          >
            <Plug className="size-3.5" />
            {t('auto.components.TaskPage.inbox.connectMore', 'Connect Jira and more sources')}
          </button>
        </div>
      )}
    </section>
  )
}
