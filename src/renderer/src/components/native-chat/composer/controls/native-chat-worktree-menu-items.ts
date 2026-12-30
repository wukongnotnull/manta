import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { repoMatchesHostIdentity, repoOwnsWorktreeHost } from '@/store/repos/repo-host-identity'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { toVisibleWorktree } from '@/store/slices/worktrees/listing/worktree-catalog-visibility'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { mergeExternalWorktreeInboxPaths } from '../../../../../../shared/worktree/visibility/external-worktree-inbox'
import type { DetectedWorktree, Worktree } from '../../../../../../shared/worktree/types'

export type NativeChatWorktreeMenuItem = {
  worktree: Worktree
  isExternal: boolean
  needsImport: boolean
}

export function matchesWorktreeMenuHost(
  worktree: Pick<Worktree, 'hostId' | 'runtimeOwnerEnvironmentId'>,
  hostId?: ExecutionHostId
): boolean {
  if (!hostId) {
    return true
  }
  const parsed = parseExecutionHostId(hostId)
  if (parsed?.kind === 'runtime') {
    if (worktree.runtimeOwnerEnvironmentId) {
      return worktree.runtimeOwnerEnvironmentId === parsed.environmentId
    }
    return worktree.hostId === hostId
  }
  if (worktree.runtimeOwnerEnvironmentId) {
    return false
  }
  return worktree.hostId ? worktree.hostId === hostId : hostId === 'local'
}

function isHiddenDiscoverableExternalWorktree(worktree: DetectedWorktree): boolean {
  return (
    !worktree.visible &&
    !worktree.removing &&
    !worktree.isMainWorktree &&
    worktree.ownership !== 'agent-scratch' &&
    !worktree.visibilitySource
  )
}

function isExternalDetectedWorktree(detected: DetectedWorktree | undefined): boolean {
  if (!detected || detected.isMainWorktree) {
    return false
  }
  return (
    detected.ownership === 'external' ||
    detected.ownership === 'agent-scratch' ||
    detected.visibilitySource !== undefined
  )
}

export function buildNativeChatWorktreeMenuItems(
  repoWorktrees: readonly Worktree[],
  detectedWorktrees: readonly DetectedWorktree[] | undefined,
  hostId?: ExecutionHostId
): NativeChatWorktreeMenuItem[] {
  const hostDetected = (detectedWorktrees ?? []).filter((wt) => matchesWorktreeMenuHost(wt, hostId))
  const detectedById = new Map<string, DetectedWorktree>()
  for (const wt of hostDetected) {
    detectedById.set(wt.id, wt)
  }

  const items: NativeChatWorktreeMenuItem[] = []
  const seenIds = new Set<string>()

  for (const wt of repoWorktrees) {
    if (!matchesWorktreeMenuHost(wt, hostId) || wt.removing) {
      continue
    }
    seenIds.add(wt.id)
    items.push({
      worktree: wt,
      isExternal: !wt.isMainWorktree && isExternalDetectedWorktree(detectedById.get(wt.id)),
      needsImport: false
    })
  }

  for (const wt of hostDetected) {
    if (seenIds.has(wt.id) || !isHiddenDiscoverableExternalWorktree(wt)) {
      continue
    }
    seenIds.add(wt.id)
    items.push({
      worktree: toVisibleWorktree(wt),
      isExternal: true,
      needsImport: true
    })
  }

  return items.sort((left, right) => {
    if (left.worktree.isMainWorktree !== right.worktree.isMainWorktree) {
      return left.worktree.isMainWorktree ? -1 : 1
    }
    return left.worktree.displayName.localeCompare(right.worktree.displayName)
  })
}

type ImportExternalWorktreeStoreSlice = Pick<
  AppState,
  'repos' | 'worktreesByRepo' | 'updateRepo' | 'fetchWorktrees'
> & {
  settings?: Partial<AppState['settings']>
}

export type ImportExternalWorktreeResult = { ok: true; worktree: Worktree } | { ok: false }

export async function importExternalWorktreeForMenu({
  repoId,
  hostId,
  worktree,
  getState = useAppStore.getState
}: {
  repoId: string
  hostId?: ExecutionHostId
  worktree: Worktree
  getState?: () => ImportExternalWorktreeStoreSlice
}): Promise<ImportExternalWorktreeResult> {
  const state = getState()
  const matchingRepos = state.repos.filter((candidate) => candidate.id === repoId)
  const repo = hostId
    ? (matchingRepos.find((candidate) => repoMatchesHostIdentity(candidate, repoId, hostId)) ??
      null)
    : matchingRepos.length === 1
      ? matchingRepos[0]
      : (matchingRepos.find((candidate) => repoOwnsWorktreeHost(candidate, worktree)) ?? null)
  if (!repo) {
    return { ok: false }
  }

  const importedExternalWorktreePaths = mergeExternalWorktreeInboxPaths(
    repo.importedExternalWorktreePaths,
    [worktree.path]
  )
  const externalWorktreeInboxBaselinePaths = mergeExternalWorktreeInboxPaths(
    repo.externalWorktreeInboxBaselinePaths,
    [worktree.path]
  )
  const updates = {
    importedExternalWorktreePaths,
    externalWorktreeInboxBaselinePaths
  }
  const updated = hostId
    ? await state.updateRepo(repo.id, updates, { hostId })
    : await state.updateRepo(repo.id, updates)
  if (!updated) {
    return { ok: false }
  }

  await state.fetchWorktrees(repo.id, {
    requireAuthoritative: true,
    ...(hostId ? { executionHostId: hostId } : {})
  })
  const refreshed = (selectWorktreesByRepo(getState())[repo.id] ?? []).find(
    (candidate) => candidate.id === worktree.id && matchesWorktreeMenuHost(candidate, hostId)
  )
  return { ok: true, worktree: refreshed ?? worktree }
}

export async function importExternalWorktreeOnce(args: {
  inFlightRef: { current: string | null }
  repoId: string
  hostId?: ExecutionHostId
  worktree: Worktree
}): Promise<Worktree | 'skipped' | 'failed'> {
  if (args.inFlightRef.current === args.worktree.id) {
    return 'skipped'
  }
  args.inFlightRef.current = args.worktree.id
  try {
    const imported = await importExternalWorktreeForMenu({
      repoId: args.repoId,
      hostId: args.hostId,
      worktree: args.worktree
    })
    return imported.ok ? imported.worktree : 'failed'
  } finally {
    if (args.inFlightRef.current === args.worktree.id) {
      args.inFlightRef.current = null
    }
  }
}
