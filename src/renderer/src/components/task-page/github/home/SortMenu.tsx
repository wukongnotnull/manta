import { Check, CaretDown } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import type { TypeSortKey } from './github-type-query'
import { reactions, type LocalSort } from './task-rows'
import { useTranslate } from '@/i18n/use-translate'

export function SortMenu({
  sort,
  local,
  enabled,
  onPick
}: {
  sort: TypeSortKey | null
  local?: LocalSort
  enabled: boolean
  onPick: (key: TypeSortKey | null, custom?: LocalSort) => void
}) {
  const t = useTranslate()
  const fields = {
    created: t('tasksUi.created', 'Created on'),
    updated: t('tasksUi.updated', 'Last updated'),
    comments: t('tasksUi.comments', 'Total comments'),
    bestmatch: t('tasksUi.match', 'Best match'),
    reactions: t('tasksUi.reactions', 'Reactions')
  }
  const order = local?.order ?? (sort?.endsWith('-asc') ? 'asc' : 'desc')
  const field =
    local?.field ??
    (sort?.startsWith('comments')
      ? 'comments'
      : sort?.startsWith('updated')
        ? 'updated'
        : 'created')
  const directions = {
    asc: t('auto.components.TaskPage.sort.oldest', 'Oldest'),
    desc: t('auto.components.TaskPage.sort.newest', 'Newest')
  }
  const defaultReaction = local?.reaction ?? 'THUMBS_UP'
  const pick = (
    by: keyof typeof fields,
    dir: 'asc' | 'desc' = order,
    reaction = defaultReaction
  ) => {
    if (by === 'reactions' || by === 'bestmatch') {
      onPick(null, { field: by, order: dir, reaction })
    } else {
      onPick(by === 'created' && dir === 'desc' ? null : `${by}-${dir}`)
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- compact segmented-row trigger */}
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 rounded-md h-6 px-2 text-[11.5px] leading-normal text-muted-foreground hover:bg-accent/60"
        >
          {field === 'created'
            ? directions[order]
            : field === 'updated'
              ? order === 'desc'
                ? t('auto.components.TaskPage.sort.recentlyUpdated', 'Recently updated')
                : t('auto.components.TaskPage.sort.leastRecentlyUpdated', 'Least recently updated')
              : field === 'comments'
                ? order === 'desc'
                  ? t('auto.components.TaskPage.sort.mostCommented', 'Most commented')
                  : t('auto.components.TaskPage.sort.leastCommented', 'Least commented')
                : field === 'reactions'
                  ? order === 'desc'
                    ? t('tasksUi.most', 'Most reactions')
                    : t('tasksUi.least', 'Least reactions')
                  : fields[field]}{' '}
          <CaretDown className="size-[9px]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>{t('auto.components.TaskPage.sort.by', 'Sort by')}</DropdownMenuLabel>
        {(['created', 'updated', 'comments', 'bestmatch'] as const).map((key) =>
          key === 'bestmatch' && !enabled ? null : (
            <DropdownMenuItem key={key} onSelect={() => pick(key)}>
              <span className="flex-1">{fields[key]}</span>
              {field === key && <Check />}
            </DropdownMenuItem>
          )
        )}
        {enabled && (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              {fields.reactions}
              {field === 'reactions' && <Check />}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {Object.entries(reactions).map(([name, emoji]) => (
                <DropdownMenuItem key={name} onSelect={() => pick('reactions', order, name)}>
                  {emoji}
                  {field === 'reactions' && name === local?.reaction && <Check />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )}
        {field !== 'bestmatch' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t('tasksUi.order', 'Order')}</DropdownMenuLabel>
            {(['asc', 'desc'] as const).map((key) => (
              <DropdownMenuItem key={key} onSelect={() => pick(field, key)}>
                <span className="flex-1">{directions[key]}</span>
                {order === key && <Check />}
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
