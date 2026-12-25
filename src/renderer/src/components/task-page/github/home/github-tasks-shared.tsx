import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import { formatRelativeTime } from '../../task-page-source-context'
import { cn } from '@/lib/class-names'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { ArrowUpRight } from 'lucide-react'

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
      dot: 'bg-emerald-500',
      text: t('auto.components.TaskPage.inbox.ciPassing', 'CI passing'),
      tone: 'text-emerald-600 dark:text-emerald-400'
    },
    failure: {
      dot: 'bg-red-500',
      text: t('auto.components.TaskPage.inbox.ciFailing', 'CI failing'),
      tone: 'text-red-600 dark:text-red-400'
    },
    pending: {
      dot: 'bg-amber-500',
      text: t('auto.components.TaskPage.inbox.ciPending', 'CI pending'),
      tone: 'text-amber-600 dark:text-amber-400'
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

/**
 * One task row: the whole surface opens the detail, the hover 开始 button
 * starts a workspace. Loose density (inbox) is px-4 py-3, dense is px-3 py-1.5.
 */
export function TaskRowShell({
  dense,
  onOpen,
  onStart,
  startLabel,
  children
}: {
  dense?: boolean
  onOpen: () => void
  onStart?: () => void
  startLabel: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="group/taskrow relative rounded-lg transition-colors hover:bg-accent/60">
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
          'flex w-full cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          dense ? 'px-3 py-1.5' : 'px-4 py-3'
        )}
      >
        {children}
      </div>
      {onStart ? (
        <span
          className={cn(
            'absolute top-1/2 right-2 z-[2] -translate-y-1/2',
            dense
              ? 'opacity-0 transition-opacity group-hover/taskrow:opacity-100 group-focus-within/taskrow:opacity-100'
              : ''
          )}
        >
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={(event) => {
              event.stopPropagation()
              onStart()
            }}
          >
            {startLabel}
            <ArrowUpRight className="size-3" />
          </Button>
        </span>
      ) : null}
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
      <span className="text-muted-foreground [&>svg]:size-3.5">{icon}</span>
      <span className="text-[12.5px] font-medium text-foreground/80">{title}</span>
      {count != null && count > 0 ? (
        <span className="text-[11.5px] text-muted-foreground tabular-nums">
          {count.toLocaleString(intlLocale)}
        </span>
      ) : null}
    </div>
  )
}
