import { diffLines } from 'diff'
import type { RuntimeGitContext } from '@/runtime/source-control/git/runtime-git-client-context'
import {
  getRuntimeGitBranchCompare,
  getRuntimeGitBranchDiff,
  getRuntimeGitDiff
} from '@/runtime/source-control/git/runtime-git-diff-client'
import { getRuntimeGitStatus } from '@/runtime/source-control/git/runtime-git-status-client'
import {
  getWorktreeGitOwnerTarget,
  requireGitOwnerTarget
} from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { getConnectionId } from '@/lib/workspace/ownership/connection-context'
import type { GitStatusEntry } from '../../../../../../shared/git/status/git-status-types'
import type {
  GitBranchCompareResult,
  GitBranchCompareSummary,
  GitDiffResult
} from '../../../../../../shared/git/diff/git-diff-compare-types'

export type SidePanelChangesScope = 'uncommitted' | 'branch'

export type SidePanelChange = {
  path: string
  oldPath?: string
  isNew: boolean
  isDeleted: boolean
  /** Undefined when git could not count lines, e.g. a binary file. */
  added?: number
  removed?: number
  /** Set in the branch scope: the file changed in a branch commit, on disk, or both. */
  committed?: boolean
  uncommitted?: boolean
}

export type SidePanelChangesTarget = { worktreeId: string; worktreePath: string }

export function sidePanelGitContext({
  worktreeId,
  worktreePath
}: SidePanelChangesTarget): RuntimeGitContext {
  return {
    target: requireGitOwnerTarget(getWorktreeGitOwnerTarget(worktreeId)),
    worktreeId,
    worktreePath,
    connectionId: getConnectionId(worktreeId) ?? undefined
  }
}

function addCount(total: number | undefined, value: number | undefined): number | undefined {
  return total === undefined || value === undefined ? undefined : total + value
}

/** One row per path: a file both staged and edited again shows its whole change against HEAD. */
export function mergeUncommittedChanges(entries: readonly GitStatusEntry[]): SidePanelChange[] {
  const byPath = new Map<string, SidePanelChange>()
  for (const entry of entries) {
    const isNew = entry.status === 'added' || entry.status === 'untracked'
    const isDeleted = entry.status === 'deleted'
    const existing = byPath.get(entry.path)
    if (!existing) {
      byPath.set(entry.path, {
        path: entry.path,
        ...(entry.oldPath ? { oldPath: entry.oldPath } : {}),
        isNew,
        isDeleted,
        added: entry.added,
        removed: entry.removed
      })
      continue
    }
    existing.isNew ||= isNew
    existing.isDeleted = isDeleted
    existing.oldPath ??= entry.oldPath
    existing.added = addCount(existing.added, entry.added)
    existing.removed = addCount(existing.removed, entry.removed)
  }
  return [...byPath.values()]
}

export function branchChanges(result: GitBranchCompareResult): SidePanelChange[] {
  return result.entries.map((entry) => ({
    path: entry.path,
    ...(entry.oldPath ? { oldPath: entry.oldPath } : {}),
    isNew: entry.status === 'added',
    isDeleted: entry.status === 'deleted',
    added: entry.added,
    removed: entry.removed
  }))
}

export function sumChanges(changes: readonly SidePanelChange[]): {
  added: number
  removed: number
} {
  return changes.reduce(
    (total, change) => ({
      added: total.added + (change.added ?? 0),
      removed: total.removed + (change.removed ?? 0)
    }),
    { added: 0, removed: 0 }
  )
}

export async function readUncommittedChanges(
  target: SidePanelChangesTarget
): Promise<SidePanelChange[]> {
  const status = await getRuntimeGitStatus(sidePanelGitContext(target), {
    admissionTier: 'interactive'
  })
  return mergeUncommittedChanges(status.entries)
}

export function readBranchCompare(
  target: SidePanelChangesTarget,
  baseRef: string
): Promise<GitBranchCompareResult> {
  return getRuntimeGitBranchCompare(sidePanelGitContext(target), baseRef)
}

export async function readAllChanges(
  target: SidePanelChangesTarget,
  baseRef: string
): Promise<{ changes: SidePanelChange[]; compare: GitBranchCompareSummary }> {
  const [result, working] = await Promise.all([
    readBranchCompare(target, baseRef),
    readUncommittedChanges(target)
  ])
  const byPath = new Map<string, SidePanelChange>(
    branchChanges(result).map((change) => [change.path, { ...change, committed: true }])
  )
  const overlapping: SidePanelChange[] = []
  for (const change of working) {
    const committed = byPath.get(change.path)
    if (!committed) {
      byPath.set(change.path, { ...change, uncommitted: true })
      continue
    }
    if (committed.isNew && change.isDeleted) {
      byPath.delete(change.path)
      continue
    }
    const merged = { ...committed, isDeleted: change.isDeleted, uncommitted: true }
    byPath.set(change.path, merged)
    overlapping.push(merged)
  }
  // Git counts each side separately; a file edited in both needs its base-to-disk count.
  await Promise.all(
    overlapping.map(async (change) => {
      const counts = await readChangeDiff(target, change, result.summary).then(
        lineCounts,
        () => undefined
      )
      change.added = counts?.added
      change.removed = counts?.removed
    })
  )
  return { changes: [...byPath.values()], compare: result.summary }
}

function lineCounts(result: GitDiffResult): { added: number; removed: number } | undefined {
  if (result.kind !== 'text' || result.largeDiffRenderLimit) {
    return undefined
  }
  let added = 0
  let removed = 0
  for (const part of diffLines(result.originalContent, result.modifiedContent)) {
    if (part.added) {
      added += part.count
    } else if (part.removed) {
      removed += part.count
    }
  }
  return { added, removed }
}

function readBranchFileDiff(
  context: RuntimeGitContext,
  change: SidePanelChange,
  compare: GitBranchCompareSummary
): Promise<GitDiffResult> {
  if (!compare.baseOid || !compare.headOid || !compare.mergeBase) {
    return Promise.reject(new Error(compare.errorMessage ?? 'The branch comparison is not ready.'))
  }
  return getRuntimeGitBranchDiff(context, {
    compare: {
      baseRef: compare.baseRef,
      baseOid: compare.baseOid,
      headOid: compare.headOid,
      mergeBase: compare.mergeBase
    },
    filePath: change.path,
    ...(change.oldPath ? { oldPath: change.oldPath } : {})
  })
}

/** With a branch compare, the diff runs from the merge base to the files on disk. */
export async function readChangeDiff(
  target: SidePanelChangesTarget,
  change: SidePanelChange,
  compare: GitBranchCompareSummary | null
): Promise<GitDiffResult> {
  const context = sidePanelGitContext(target)
  if (compare && !change.uncommitted) {
    return readBranchFileDiff(context, change, compare)
  }
  const working = getRuntimeGitDiff(context, {
    filePath: change.path,
    staged: false,
    compareAgainstHead: true,
    ...(change.oldPath ? { oldPath: change.oldPath } : {})
  })
  if (!compare || !change.committed) {
    return working
  }
  const [committed, current] = await Promise.all([
    readBranchFileDiff(context, change, compare),
    working
  ])
  if (current.kind !== 'text') {
    return current
  }
  return committed.kind === 'text'
    ? { ...current, originalContent: committed.originalContent }
    : committed
}
