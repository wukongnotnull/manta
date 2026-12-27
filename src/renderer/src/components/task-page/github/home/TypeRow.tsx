import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'

type Model = TaskPageComposerActionsModel
import { TaskRowShell, formatRelativeTime } from './github-tasks-shared'
import { workItemRepoFullName } from './GitHubInbox'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Check, GitMerge } from '@phosphor-icons/react'

export function TypeRow({
  item,
  showRepo,
  model
}: {
  item: GitHubWorkItem
  showRepo: boolean
  model: Model
}): React.JSX.Element {
  const t = useTranslate()
  const closed = item.state === 'closed' || item.state === 'merged'
  const repoFull = workItemRepoFullName(item)
  return (
    <TaskRowShell
      dense
      onOpen={() => model.openGitHubDetailPage(item)}
      onStart={() => model.handleOpenOrUseGitHubWorkItem(item)}
      startLabel={t('auto.components.TaskPage.inbox.start', 'Start')}
    >
      {closed ? (
        <span
          className="shrink-0 text-muted-foreground"
          title={
            item.state === 'merged'
              ? t('auto.components.TaskPage.inbox.merged', 'Merged')
              : t('auto.components.TaskPage.inbox.closed', 'Closed')
          }
        >
          {item.state === 'merged' ? <GitMerge className="size-3" /> : <Check className="size-3" />}
        </span>
      ) : null}
      <span className="shrink-0 font-mono text-[12px] text-muted-foreground">#{item.number}</span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-[13px]',
          closed ? 'text-foreground/70' : 'text-foreground'
        )}
      >
        {item.state === 'draft' ? (
          <span className="text-muted-foreground">
            {t('auto.components.TaskPage.inbox.draft', '[Draft]')}{' '}
          </span>
        ) : null}
        {item.title}
      </span>
      {showRepo && repoFull ? (
        <span className="hidden shrink-0 font-mono text-[10.5px] text-muted-foreground lg:inline">
          {repoFull.split('/')[1] ?? repoFull}
        </span>
      ) : null}
      {item.labels.slice(0, 2).map((label) => (
        <span
          key={label}
          className="hidden shrink-0 rounded-full border border-border/60 px-1.5 py-0.5 text-[10px] text-muted-foreground md:inline-block"
        >
          {label}
        </span>
      ))}
      {item.author ? (
        <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">
          @{item.author}
        </span>
      ) : null}
      <span className="shrink-0 pr-8 text-[11px] text-muted-foreground">
        {formatRelativeTime(item.updatedAt)}
      </span>
    </TaskRowShell>
  )
}
