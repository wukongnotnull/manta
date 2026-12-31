import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import { formatRelativeTime } from '../../task-page-source-context'
import { cn } from '@/lib/class-names'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { TaskWorkspaceAction } from '../../TaskWorkspaceAction'
import { findGithubWorkItemWorkspaceAttachment } from '@/lib/work-items/github/github-work-item-workspace-attachment'

export { formatRelativeTime }

/** CI status is the one place color carries signal on this page. */
export function ChecksBadge({
  status
}: {
  status: GitHubWorkItem['checksStatus']
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!status || status === 'neutral') {
    return null
  }
  const map = {
    success: {
      dot: 'bg-status-success',
      text: t('auto.components.TaskPage.inbox.ciPassing', 'CI passing'),
      tone: 'text-status-success'
    },
    failure: {
      dot: 'bg-destructive',
      text: t('auto.components.TaskPage.inbox.ciFailing', 'CI failing'),
      tone: 'text-destructive'
    },
    pending: {
      dot: 'bg-status-warning',
      text: t('auto.components.TaskPage.inbox.ciPending', 'CI pending'),
      tone: 'text-status-warning-text'
    }
  } as const
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the undefined check below handles statuses outside the map.
  const m = map[status as keyof typeof map]
  if (!m) {
    return null
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11.5px]', m.tone)}>
      <span className={cn('size-2 rounded-full', m.dot)} />
      {m.text}
    </span>
  )
}

export function TaskRowShell({
  dense,
  onOpen,
  item,
  model,
  startLabel,
  children
}: {
  dense?: boolean
  onOpen: () => void
  item: GitHubWorkItem
  model: TaskPageComposerActionsModel
  startLabel: string
  children: React.ReactNode
}): React.JSX.Element {
  const candidates = model.githubTaskAttachments?.get(`${item.type}:${item.number}`) ?? []
  const attached = candidates.filter((w) =>
    findGithubWorkItemWorkspaceAttachment([w], item.repoId, item.type, item.number, item.url)
  )

  return (
    <div className="group/taskrow relative flex min-w-0 items-center rounded-lg transition-colors hover:bg-control-ghost-hover">
      {/* oxlint-disable-next-line manta/shared-controls -- a native button cannot nest the row's own start action; the row needs button semantics on a container. */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onOpen()
          }
        }}
        className={cn(
          'flex min-w-0 flex-1 cursor-pointer items-center gap-3 @max-[30rem]/rail-page:gap-1.5 rounded-lg text-left focus-visible:outline-none focus-visible:shadow-control-focus',
          dense ? 'px-3 py-1.5' : 'px-4 py-3',
          attached.length === 1
            ? dense
              ? 'pr-28 @min-[36rem]/rail-page:pr-20'
              : 'pr-28 @min-[36rem]/rail-page:pr-14'
            : dense
              ? '@max-[36rem]/rail-page:pr-11'
              : '@max-[36rem]/rail-page:pr-[72px]'
        )}
      >
        {children}
      </div>
      <div className="absolute right-0 top-1/2 z-[2] -translate-y-1/2">
        <TaskWorkspaceAction
          attached={attached}
          dense={dense}
          startLabel={startLabel}
          onOpen={(id) => model.handleOpenOrUseGitHubWorkItem(item, id)}
          onCreate={() => model.handleUseWorkItem(item)}
        />
      </div>
    </div>
  )
}

export function TaskSectionHead({
  icon,
  title,
  count
}: {
  icon: React.ReactNode
  title: string
  count?: number
}): React.JSX.Element {
  const intlLocale = useIntlLocale()
  return (
    <div className="flex items-center gap-1.5 px-1 pt-4 pb-1.5">
      <span className="text-control-placeholder [&>svg]:size-3.5">{icon}</span>
      <span className="text-[12.5px] font-medium text-foreground/80">{title}</span>
      {count != null && count > 0 ? (
        <span className="text-[11.5px] text-control-placeholder tabular-nums">
          {count.toLocaleString(intlLocale)}
        </span>
      ) : null}
    </div>
  )
}
