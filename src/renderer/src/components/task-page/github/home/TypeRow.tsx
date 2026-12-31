import { TaskLabel } from './TaskLabel'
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
      item={item}
      model={model}
      startLabel={t('auto.components.TaskPage.inbox.start', 'Start')}
    >
      {closed ? (
        <span
          className="shrink-0 text-control-placeholder"
          title={
            item.state === 'merged'
              ? t('auto.components.TaskPage.inbox.merged', 'Merged')
              : t('auto.components.TaskPage.inbox.closed', 'Closed')
          }
        >
          {item.state === 'merged' ? <GitMerge className="size-3" /> : <Check className="size-3" />}
        </span>
      ) : null}
      <span className="shrink-0 font-mono text-[12px] leading-normal text-control-placeholder">
        #{item.number}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-[13px] leading-normal',
          closed ? 'text-muted-foreground' : 'text-foreground'
        )}
      >
        {item.state === 'draft' ? (
          <span className="text-control-placeholder">
            {t('auto.components.TaskPage.inbox.draft', '[Draft]')}{' '}
          </span>
        ) : null}
        {item.title}
      </span>
      {showRepo && repoFull ? (
        <span className="hidden shrink-0 font-mono text-[10.5px] text-control-placeholder @min-[56rem]/rail-page:inline">
          {repoFull.split('/')[1] ?? repoFull}
        </span>
      ) : null}
      {item.labels.slice(0, 2).map((label) => (
        <TaskLabel key={label} label={label} color={item.labelColors?.[label]} dense />
      ))}
      {item.author ? (
        <span className="hidden shrink-0 text-[11px] leading-normal text-control-placeholder @min-[40rem]/rail-page:inline">
          @{item.author}
        </span>
      ) : null}
      <span className="shrink-0 pr-8 @max-[36rem]/rail-page:hidden text-[11px] leading-normal text-control-placeholder">
        {formatRelativeTime(item.updatedAt)}
      </span>
    </TaskRowShell>
  )
}
