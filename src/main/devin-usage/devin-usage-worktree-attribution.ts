import {
  defaultUsageProjectLabel,
  normalizeComparablePath
} from '../usage/worktree-attribution/usage-path-comparison'
import type { UsageScanWorktreeRef } from '../usage/provider-lifecycle/usage-provider-contract'
import type { UsageWorktreeResolver } from '../usage/worktree-attribution/usage-worktree-resolver'
import type { DevinUsageAttributedEvent, DevinUsageParsedEvent } from './types'

export type DevinUsageWorktreeRef = UsageScanWorktreeRef

function localDayFromTimestamp(timestamp: string): string | null {
  const parsed = new Date(timestamp)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function attributeDevinUsageEvent(
  event: DevinUsageParsedEvent,
  resolveWorktree: UsageWorktreeResolver
): Promise<DevinUsageAttributedEvent | null> {
  const day = localDayFromTimestamp(event.timestamp)
  if (!day) {
    return null
  }

  let repoId: string | null = null
  let worktreeId: string | null = null
  let projectKey = 'unscoped'
  let projectLabel = defaultUsageProjectLabel(event.cwd)

  if (event.cwd) {
    const worktree = resolveWorktree(event.cwd)
    if (worktree) {
      repoId = worktree.repoId
      worktreeId = worktree.worktreeId
      projectKey = `worktree:${worktree.worktreeId}`
      projectLabel = worktree.displayName
    } else {
      projectKey = `cwd:${normalizeComparablePath(event.cwd)}`
    }
  }

  return {
    ...event,
    day,
    projectKey,
    projectLabel,
    repoId,
    worktreeId
  }
}
