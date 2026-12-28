import { getWorktreeSortLabel } from '../../../../../../shared/sidebar-list/sorting/smart-sort'
import {
  compareCreatedStamps,
  compareRecentStamps,
  compareSmartStamps,
  createdStamp,
  recentStamp
} from '../../../../../../shared/sidebar-list/sorting/stamp-order'
import {
  buildWorkspaceRowComparator,
  type WorkspaceSortBy as SortBy,
  type WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import { getWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { RepoDisplayNameMap } from './incremental-stamp-sort-delta'

export function buildStampSortComparator(
  sortBy: SortBy,
  repoMap: RepoDisplayNameMap,
  sortDirection?: WorkspaceSortDirection
): (a: Worktree, b: Worktree) => number {
  let lazyLabels: Map<Worktree, string> | undefined
  const label = (worktree: Worktree): string => {
    let cached = lazyLabels?.get(worktree)
    if (cached === undefined) {
      cached = getWorktreeSortLabel(worktree)
      ;(lazyLabels ??= new Map()).set(worktree, cached)
    }
    return cached
  }
  return buildWorkspaceRowComparator<Worktree>(
    sortBy,
    {
      label,
      identity: getWorktreeHostIdentity,
      repoLabel: (worktree) => repoMap.get(worktree.repoId)?.displayName ?? '',
      manualRank: (worktree) => worktree.manualOrder ?? worktree.sortOrder,
      recentActivity: recentStamp,
      createdAt: createdStamp,
      compareRecent: compareRecentStamps,
      compareCreated: compareCreatedStamps,
      compareSmart: compareSmartStamps
    },
    sortDirection
  )
}

export function binarySearchRange(
  sorted: readonly Worktree[],
  target: Worktree,
  lowStart: number,
  highEnd: number,
  cmp: (a: Worktree, b: Worktree) => number
): number {
  let low = lowStart
  let high = highEnd
  while (low < high) {
    const mid = (low + high) >>> 1
    if (cmp(sorted[mid], target) < 0) {
      low = mid + 1
    } else {
      high = mid
    }
  }
  return low
}
