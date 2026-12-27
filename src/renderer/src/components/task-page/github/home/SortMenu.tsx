import { Check, CaretDown as ChevronDown } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu'
import type { TypeSortKey } from './github-type-query'
import { useTranslate } from '@/i18n/use-translate'

const SORT_KEYS: TypeSortKey[] = [
  'created-desc',
  'created-asc',
  'updated-desc',
  'updated-asc',
  'comments-desc',
  'comments-asc'
]

export function SortMenu({
  sort,
  onPick
}: {
  sort: TypeSortKey | null
  onPick: (key: TypeSortKey | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  const labels: Record<TypeSortKey, string> = {
    'created-desc': t('auto.components.TaskPage.sort.newest', 'Newest'),
    'created-asc': t('auto.components.TaskPage.sort.oldest', 'Oldest'),
    'updated-desc': t('auto.components.TaskPage.sort.recentlyUpdated', 'Recently updated'),
    'updated-asc': t(
      'auto.components.TaskPage.sort.leastRecentlyUpdated',
      'Least recently updated'
    ),
    'comments-desc': t('auto.components.TaskPage.sort.mostCommented', 'Most commented'),
    'comments-asc': t('auto.components.TaskPage.sort.leastCommented', 'Least commented')
  }
  const current = sort ?? 'created-desc'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- the 12px sort trigger with a 10px chevron matches the prototype filter row, below shared control sizes. */}
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1.5 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-accent/60"
        >
          {labels[current]}
          <ChevronDown className="size-2.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('auto.components.TaskPage.sort.by', 'Sort by')}</DropdownMenuLabel>
        {SORT_KEYS.map((key) => (
          <DropdownMenuItem key={key} onClick={() => onPick(key === 'created-desc' ? null : key)}>
            <span className="flex-1">{labels[key]}</span>
            {current === key ? <Check className="size-3.5" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
