import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { WorktreeJumpPaletteController } from '../use-worktree-jump-palette-controller'
import type { PaletteItem } from '../worktree-jump-palette-model'
import { matchesPaletteTypeFilter } from './worktree-jump-palette-type-filter'

export function getWorktreeJumpPaletteResultCount(
  controller: WorktreeJumpPaletteController
): number {
  if (!controller.hasQuery) {
    return controller.selectableItems.length
  }
  const matchesType = (item: PaletteItem): boolean =>
    matchesPaletteTypeFilter(item, controller.resultTypeFilter)
  return (
    controller.worktreeItems.filter(matchesType).length +
    controller.projectTargetItems.filter(matchesType).length +
    controller.middleItems.filter(matchesType).length +
    controller.openTabItems.filter(matchesType).length +
    controller.taskItems.filter(matchesType).length +
    controller.extraSections.reduce(
      (count, section) => count + section.items.filter(matchesType).length,
      0
    )
  )
}

export function getWorktreeJumpPaletteEmptyState(
  controller: WorktreeJumpPaletteController,
  t: Translate = translate
): {
  title: string
  subtitle: string
} {
  if (controller.filterActive) {
    return {
      title: t('worktreeJumpPalette.filter.emptyTitle', 'No results match the active filter'),
      subtitle: t(
        'worktreeJumpPalette.filter.emptySubtitle',
        'Clear the filter above, or widen it to more hosts and projects.'
      )
    }
  }
  if (controller.resultTypeFilter !== 'all') {
    return {
      title: t('worktreeJumpPalette.typeFilter.emptyTitle', 'No results in this type'),
      subtitle: t(
        'worktreeJumpPalette.typeFilter.emptySubtitle',
        'Switch to All or another type above.'
      )
    }
  }
  if (
    (controller.hasAnySearchableWorktrees ||
      controller.hasAnyProjectSearchCandidates ||
      controller.hasAnyMiddleResults ||
      controller.hasAnyOpenTabs) &&
    controller.hasQuery
  ) {
    return {
      title: t('worktreeJumpPalette.noMatches', 'No matches'),
      subtitle: ''
    }
  }
  if (!controller.hasQuery && controller.hasAnyWorktrees && !controller.hasAnyOpenTabs) {
    return {
      title: t('auto.components.WorktreeJumpPalette.f60f8730be', 'No other worktrees to switch to'),
      subtitle: t(
        'auto.components.WorktreeJumpPalette.b781ae05e3',
        'Type to search worktrees, settings, tabs, and actions.'
      )
    }
  }
  return {
    title: t(
      'auto.components.WorktreeJumpPalette.1628fd7dfa',
      'No active worktrees, settings, actions, or open tabs'
    ),
    subtitle: t(
      'auto.components.WorktreeJumpPalette.f7fda8d562',
      'Create a worktree or open a tab in Orca to get started.'
    )
  }
}
