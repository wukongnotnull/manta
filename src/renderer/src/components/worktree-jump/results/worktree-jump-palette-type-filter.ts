import {
  BOT_PALETTE_SOURCE_ID,
  BOT_TEMPLATE_PALETTE_SOURCE_ID,
  EXTENSION_TAB_PALETTE_SOURCE_ID
} from '@/components/cmd-j/palette-extra-results'
import type { PaletteItem } from '../worktree-jump-palette-model'

export const WORKTREE_JUMP_PALETTE_TYPE_FILTERS = [
  'all',
  'sessions',
  'code',
  'projects',
  'tasks',
  'actions'
] as const

export type WorktreeJumpPaletteTypeFilter = (typeof WORKTREE_JUMP_PALETTE_TYPE_FILTERS)[number]

type WorktreeJumpPaletteConcreteType = Exclude<WorktreeJumpPaletteTypeFilter, 'all'>

/** Unknown extra sources stay in All. */
export function paletteTypeForItem(item: PaletteItem): WorktreeJumpPaletteConcreteType | null {
  switch (item.type) {
    case 'workspace-tab':
      return item.result.contentType === 'agent-session' ? 'sessions' : 'code'
    case 'browser-page':
    case 'simulator-tab':
    case 'worktree':
      return 'code'
    case 'project-target':
      return 'projects'
    case 'task':
      return 'tasks'
    case 'settings':
    case 'quick-action':
    case 'bot-scope-action':
      return 'actions'
    case 'extra':
      if (item.sourceId === BOT_PALETTE_SOURCE_ID) {
        return 'sessions'
      }
      return item.sourceId === BOT_TEMPLATE_PALETTE_SOURCE_ID ||
        item.sourceId === EXTENSION_TAB_PALETTE_SOURCE_ID
        ? 'actions'
        : null
  }
}

export function matchesPaletteTypeFilter(
  item: PaletteItem,
  filter: WorktreeJumpPaletteTypeFilter
): boolean {
  return filter === 'all' || paletteTypeForItem(item) === filter
}

export function filterPaletteItemsByType<T extends PaletteItem>(
  items: T[],
  filter: WorktreeJumpPaletteTypeFilter
): T[] {
  return filter === 'all' ? items : items.filter((item) => matchesPaletteTypeFilter(item, filter))
}

export function stepPaletteTypeFilter(
  current: WorktreeJumpPaletteTypeFilter,
  delta: -1 | 1
): WorktreeJumpPaletteTypeFilter {
  const index = WORKTREE_JUMP_PALETTE_TYPE_FILTERS.indexOf(current)
  const count = WORKTREE_JUMP_PALETTE_TYPE_FILTERS.length
  return WORKTREE_JUMP_PALETTE_TYPE_FILTERS[(index + delta + count) % count]
}
