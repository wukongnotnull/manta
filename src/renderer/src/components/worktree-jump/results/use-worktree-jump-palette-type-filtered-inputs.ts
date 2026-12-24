import { useMemo } from 'react'
import type { WorktreeJumpPaletteExtraResults } from './use-worktree-jump-palette-extra-results'
import type { WorktreeJumpPaletteOpenTabs } from '../tabs/use-worktree-jump-palette-open-tabs'
import type { WorktreeJumpPaletteProjectTargets } from '../workspaces/use-worktree-jump-palette-project-targets'
import type { WorktreeJumpPaletteQuickActions } from '../workspaces/use-worktree-jump-palette-quick-actions'
import type { WorktreeJumpPaletteRecentTabs } from '../tabs/use-worktree-jump-palette-recent-tabs'
import {
  filterPaletteItemsByType,
  type WorktreeJumpPaletteTypeFilter
} from './worktree-jump-palette-type-filter'

type WorktreeJumpPaletteTypeFilteredInputsInput = Pick<
  WorktreeJumpPaletteOpenTabs,
  'openTabItems'
> &
  Pick<WorktreeJumpPaletteRecentTabs, 'recentTabItems'> &
  Pick<WorktreeJumpPaletteProjectTargets, 'projectTargetItems'> &
  Pick<WorktreeJumpPaletteQuickActions, 'middleItems'> &
  Pick<WorktreeJumpPaletteExtraResults, 'extraSections'> & {
    resultTypeFilter: WorktreeJumpPaletteTypeFilter
  }

type WorktreeJumpPaletteTypeFilteredInputsOutput = Omit<
  WorktreeJumpPaletteTypeFilteredInputsInput,
  'resultTypeFilter'
>

export function useWorktreeJumpPaletteTypeFilteredInputs({
  resultTypeFilter,
  openTabItems: unfilteredOpenTabItems,
  recentTabItems: unfilteredRecentTabItems,
  projectTargetItems: unfilteredProjectTargetItems,
  middleItems: unfilteredMiddleItems,
  extraSections: unfilteredExtraSections
}: WorktreeJumpPaletteTypeFilteredInputsInput): WorktreeJumpPaletteTypeFilteredInputsOutput {
  return useMemo(() => {
    if (resultTypeFilter === 'all') {
      return {
        openTabItems: unfilteredOpenTabItems,
        recentTabItems: unfilteredRecentTabItems,
        projectTargetItems: unfilteredProjectTargetItems,
        middleItems: unfilteredMiddleItems,
        extraSections: unfilteredExtraSections
      }
    }
    return {
      openTabItems: filterPaletteItemsByType(unfilteredOpenTabItems, resultTypeFilter),
      recentTabItems: filterPaletteItemsByType(unfilteredRecentTabItems, resultTypeFilter),
      projectTargetItems: filterPaletteItemsByType(unfilteredProjectTargetItems, resultTypeFilter),
      middleItems: filterPaletteItemsByType(unfilteredMiddleItems, resultTypeFilter),
      extraSections: unfilteredExtraSections
        .map((section) => ({
          ...section,
          items: filterPaletteItemsByType(section.items, resultTypeFilter)
        }))
        .filter((section) => section.items.length > 0)
    }
  }, [
    resultTypeFilter,
    unfilteredOpenTabItems,
    unfilteredRecentTabItems,
    unfilteredProjectTargetItems,
    unfilteredMiddleItems,
    unfilteredExtraSections
  ])
}
