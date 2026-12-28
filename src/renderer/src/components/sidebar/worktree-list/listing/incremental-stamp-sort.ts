import { getIndexedAllWorktrees } from '@/store/slices/worktrees/listing/worktree-catalog-index'
import {
  resolveWorkspaceSortDirection,
  type WorkspaceSortBy as SortBy,
  type WorkspaceSortDirection
} from '../../../../../../shared/workspace-view/workspace-row-sort'
import { getWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  collectSortDelta,
  countRepoStats,
  haveSameRepoDisplayNames,
  type RepoDisplayNameMap,
  type WorktreesByRepo
} from './incremental-stamp-sort-delta'
import { binarySearchRange, buildStampSortComparator } from './stamp-sort-comparator'

const MIN_LIST_SIZE_FOR_BATCH_MERGE = 64
const EMPTY_ARCHIVED_SET: ReadonlySet<string> = new Set()

export type IncrementalStampSortState = {
  readonly rowsByRepo: WorktreesByRepo
  readonly sortBy: SortBy
  readonly sortDirection: WorkspaceSortDirection
  readonly repoMap: RepoDisplayNameMap
  readonly sortedWorktrees: Worktree[]
  readonly sortedIds: string[]
  readonly archivedIdentities: ReadonlySet<string>
  readonly repoKeyCount: number
  readonly hasSameHostDuplicates: boolean
}

function fullStampSort(
  worktreesByRepo: WorktreesByRepo,
  sortBy: SortBy,
  repoMap: RepoDisplayNameMap,
  sortDirection: WorkspaceSortDirection
): IncrementalStampSortState {
  const indexedAll = getIndexedAllWorktrees(worktreesByRepo)
  const { rawCount, repoKeyCount } = countRepoStats(worktreesByRepo)
  const sortedWorktrees: Worktree[] = []
  let archivedIdentities: Set<string> | null = null
  for (let i = 0; i < indexedAll.length; i += 1) {
    const worktree = indexedAll[i]
    if (worktree.isArchived) {
      ;(archivedIdentities ??= new Set()).add(getWorktreeHostIdentity(worktree))
    } else {
      sortedWorktrees.push(worktree)
    }
  }
  sortedWorktrees.sort(buildStampSortComparator(sortBy, repoMap, sortDirection))
  return {
    rowsByRepo: worktreesByRepo,
    sortBy,
    sortDirection,
    repoMap,
    sortedWorktrees,
    sortedIds: sortedWorktrees.map(getWorktreeHostIdentity),
    archivedIdentities: archivedIdentities ?? EMPTY_ARCHIVED_SET,
    repoKeyCount,
    hasSameHostDuplicates: rawCount !== indexedAll.length
  }
}

function updateArchivedIdentities(
  prev: ReadonlySet<string>,
  added: readonly string[],
  removed: readonly string[]
): ReadonlySet<string> {
  if (added.length === 0 && removed.length === 0) {
    return prev
  }
  const next = new Set(prev)
  for (const id of removed) {
    next.delete(id)
  }
  for (const id of added) {
    next.add(id)
  }
  return next.size === 0 ? EMPTY_ARCHIVED_SET : next
}

function relocateSingleWorktree(
  prev: IncrementalStampSortState,
  identity: string,
  nextW: Worktree,
  cmp: (a: Worktree, b: Worktree) => number
): { sortedWorktrees: Worktree[]; sortedIds: string[] } | null {
  const oldIndex = prev.sortedIds.indexOf(identity)
  if (oldIndex === -1) {
    return null
  }
  const count = prev.sortedWorktrees.length
  const movesEarlier = oldIndex > 0 && cmp(prev.sortedWorktrees[oldIndex - 1], nextW) > 0
  const movesLater =
    !movesEarlier && oldIndex + 1 < count && cmp(nextW, prev.sortedWorktrees[oldIndex + 1]) > 0

  if (!movesEarlier && !movesLater) {
    // Rank unchanged: keep exact sortedIds reference while refreshing the sort-key worktree reference.
    const sortedWorktrees = prev.sortedWorktrees.slice()
    sortedWorktrees[oldIndex] = nextW
    return { sortedWorktrees, sortedIds: prev.sortedIds }
  }

  const sortedWorktrees = prev.sortedWorktrees.slice()
  const sortedIds = prev.sortedIds.slice()
  const insertAt = movesEarlier
    ? binarySearchRange(prev.sortedWorktrees, nextW, 0, oldIndex, cmp)
    : binarySearchRange(prev.sortedWorktrees, nextW, oldIndex + 1, count, cmp) - 1
  if (insertAt < oldIndex) {
    for (let i = oldIndex; i > insertAt; i -= 1) {
      sortedWorktrees[i] = sortedWorktrees[i - 1]
      sortedIds[i] = sortedIds[i - 1]
    }
  } else {
    for (let i = oldIndex; i < insertAt; i += 1) {
      sortedWorktrees[i] = sortedWorktrees[i + 1]
      sortedIds[i] = sortedIds[i + 1]
    }
  }
  sortedWorktrees[insertAt] = nextW
  sortedIds[insertAt] = identity
  return { sortedWorktrees, sortedIds }
}

export function createIncrementalStampSortTracker() {
  let committed: IncrementalStampSortState | null = null
  return {
    advance: (
      worktreesByRepo: WorktreesByRepo,
      sortBy: SortBy,
      repoMap: RepoDisplayNameMap,
      sortDirection?: WorkspaceSortDirection
    ) => advanceIncrementalStampSort(committed, worktreesByRepo, sortBy, repoMap, sortDirection),
    commit: (state: IncrementalStampSortState): void => {
      committed = state
    }
  }
}
export function advanceIncrementalStampSort(
  prev: IncrementalStampSortState | null,
  worktreesByRepo: WorktreesByRepo,
  sortBy: SortBy,
  repoMap: RepoDisplayNameMap,
  sortDirection?: WorkspaceSortDirection
): IncrementalStampSortState {
  const effectiveDirection = resolveWorkspaceSortDirection(sortBy, sortDirection)
  if (
    !prev ||
    prev.sortBy !== sortBy ||
    prev.sortDirection !== effectiveDirection ||
    prev.hasSameHostDuplicates ||
    (sortBy === 'repo' && !haveSameRepoDisplayNames(prev.repoMap, repoMap))
  ) {
    return fullStampSort(worktreesByRepo, sortBy, repoMap, effectiveDirection)
  }

  if (prev.rowsByRepo === worktreesByRepo) {
    return prev.repoMap === repoMap ? prev : { ...prev, repoMap }
  }

  const delta = collectSortDelta(prev, worktreesByRepo)
  if (delta.kind === 'no-change') {
    return { ...prev, rowsByRepo: worktreesByRepo, repoMap, repoKeyCount: delta.nextRepoKeyCount }
  }
  if (delta.kind === 'fallback') {
    return fullStampSort(worktreesByRepo, sortBy, repoMap, effectiveDirection)
  }

  const nextArchivedIdentities = updateArchivedIdentities(
    prev.archivedIdentities,
    delta.archivedAdded,
    delta.archivedRemoved
  )

  const totalLiveChanges = delta.updated.length + delta.added.length + delta.removed.length
  if (totalLiveChanges === 0) {
    return {
      ...prev,
      rowsByRepo: worktreesByRepo,
      repoMap,
      archivedIdentities: nextArchivedIdentities,
      repoKeyCount: delta.nextRepoKeyCount
    }
  }

  if (delta.updated.length === 1 && delta.added.length === 0 && delta.removed.length === 0) {
    const relocated = relocateSingleWorktree(
      prev,
      delta.updated[0].identity,
      delta.updated[0].worktree,
      buildStampSortComparator(sortBy, repoMap, effectiveDirection)
    )
    if (!relocated) {
      return fullStampSort(worktreesByRepo, sortBy, repoMap, effectiveDirection)
    }
    return {
      ...prev,
      rowsByRepo: worktreesByRepo,
      repoMap,
      sortedWorktrees: relocated.sortedWorktrees,
      sortedIds: relocated.sortedIds,
      archivedIdentities: nextArchivedIdentities,
      repoKeyCount: delta.nextRepoKeyCount
    }
  }

  if (prev.sortedWorktrees.length < MIN_LIST_SIZE_FOR_BATCH_MERGE) {
    return fullStampSort(worktreesByRepo, sortBy, repoMap, effectiveDirection)
  }

  const removeSet = new Set<string>(delta.removed)
  for (let i = 0; i < delta.updated.length; i += 1) {
    removeSet.add(delta.updated[i].identity)
  }

  const baseWorktrees: Worktree[] = []
  const baseIds: string[] = []
  for (let i = 0; i < prev.sortedWorktrees.length; i += 1) {
    const id = prev.sortedIds[i]
    if (!removeSet.has(id)) {
      baseWorktrees.push(prev.sortedWorktrees[i])
      baseIds.push(id)
    }
  }

  const toInsert = [...delta.updated, ...delta.added]
  if (toInsert.length === 0) {
    return {
      ...prev,
      rowsByRepo: worktreesByRepo,
      repoMap,
      sortedWorktrees: baseWorktrees,
      sortedIds: baseIds,
      archivedIdentities: nextArchivedIdentities,
      repoKeyCount: delta.nextRepoKeyCount
    }
  }

  const cmp = buildStampSortComparator(sortBy, repoMap, effectiveDirection)
  if (toInsert.length > 1) {
    toInsert.sort((a, b) => cmp(a.worktree, b.worktree))
  }

  const nextSortedWorktrees: Worktree[] = []
  const nextSortedIds: string[] = []
  let baseCursor = 0
  for (const item of toInsert) {
    const pos = binarySearchRange(
      baseWorktrees,
      item.worktree,
      baseCursor,
      baseWorktrees.length,
      cmp
    )
    while (baseCursor < pos) {
      nextSortedWorktrees.push(baseWorktrees[baseCursor])
      nextSortedIds.push(baseIds[baseCursor])
      baseCursor += 1
    }
    nextSortedWorktrees.push(item.worktree)
    nextSortedIds.push(item.identity)
  }
  while (baseCursor < baseWorktrees.length) {
    nextSortedWorktrees.push(baseWorktrees[baseCursor])
    nextSortedIds.push(baseIds[baseCursor])
    baseCursor += 1
  }
  return {
    ...prev,
    rowsByRepo: worktreesByRepo,
    repoMap,
    sortedWorktrees: nextSortedWorktrees,
    sortedIds: nextSortedIds,
    archivedIdentities: nextArchivedIdentities,
    repoKeyCount: delta.nextRepoKeyCount
  }
}
