import type React from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import {
  WORKTREE_JUMP_PALETTE_TYPE_FILTERS,
  stepPaletteTypeFilter,
  type WorktreeJumpPaletteTypeFilter
} from './results/worktree-jump-palette-type-filter'

const LAST_TYPE_FILTER = WORKTREE_JUMP_PALETTE_TYPE_FILTERS.at(-1) ?? 'actions'

export function WorktreeJumpPaletteTypeTabs({
  value,
  onChange
}: {
  value: WorktreeJumpPaletteTypeFilter
  onChange: (next: WorktreeJumpPaletteTypeFilter) => void
}): React.JSX.Element {
  const t = useTranslate()
  const labels: Record<WorktreeJumpPaletteTypeFilter, string> = {
    all: t('worktreeJumpPalette.typeTabs.all', 'All'),
    sessions: t('worktreeJumpPalette.typeTabs.sessions', 'Sessions'),
    code: t('worktreeJumpPalette.typeTabs.code', 'Code'),
    projects: t('worktreeJumpPalette.typeTabs.projects', 'Projects'),
    tasks: t('worktreeJumpPalette.typeTabs.tasks', 'Tasks'),
    actions: t('worktreeJumpPalette.typeTabs.actions', 'Actions')
  }
  const focusType = (root: HTMLElement, type: WorktreeJumpPaletteTypeFilter): void => {
    root.querySelector<HTMLElement>(`[data-type-filter="${type}"]`)?.focus()
  }
  return (
    <div
      data-slot="palette-type-tabs"
      role="tablist"
      aria-label={t('worktreeJumpPalette.typeTabs.label', 'Result type')}
      className="scrollbar-sleek flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border/60 px-3 py-2"
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          return
        }
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
          event.stopPropagation()
          return
        }
        event.preventDefault()
        event.stopPropagation()
        const next =
          event.key === 'Home'
            ? WORKTREE_JUMP_PALETTE_TYPE_FILTERS[0]
            : event.key === 'End'
              ? LAST_TYPE_FILTER
              : stepPaletteTypeFilter(value, event.key === 'ArrowRight' ? 1 : -1)
        onChange(next)
        focusType(event.currentTarget, next)
      }}
    >
      {WORKTREE_JUMP_PALETTE_TYPE_FILTERS.map((type) => {
        const active = type === value
        return (
          <Button
            key={type}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            data-type-filter={type}
            variant="palette-tab"
            size="xs"
            className="shrink-0"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChange(type)}
          >
            {labels[type]}
          </Button>
        )
      })}
    </div>
  )
}
