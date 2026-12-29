import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import { getFolderWorkspaceHostId } from '../../../../shared/sidebar-list/hosts/folder-workspace-host-id'
import { parseWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import {
  buildNewSessionHostOptions,
  buildNewSessionProjectOptionsForHost,
  resolveCanonicalHostId
} from './new-session-selector-catalog'
import type {
  NewSessionCatalogSnapshot,
  NewSessionDraftSelection,
  NewSessionProjectSelection,
  NewSessionWorktreeMode
} from './new-session-selector-types'

export type {
  NewSessionCatalogSnapshot,
  NewSessionDraftSelection,
  NewSessionHostOption,
  NewSessionLaunchSurface,
  NewSessionProjectOption,
  NewSessionProjectSelection,
  NewSessionWorktreeMode
} from './new-session-selector-types'
export {
  buildNewSessionHostOptions,
  buildNewSessionProjectOptionsForHost
} from './new-session-selector-catalog'

export const EMPTY_NEW_SESSION_DRAFT_SELECTION: NewSessionDraftSelection = {
  initialized: false,
  hostId: LOCAL_EXECUTION_HOST_ID,
  project: null,
  worktreeMode: { kind: 'local-checkout' },
  baseBranch: null,
  launchSurface: 'default',
  agent: null,
  options: {}
}

export function projectSelectionsEqual(
  a: NewSessionProjectSelection | null,
  b: NewSessionProjectSelection | null
): boolean {
  if (a === b) {
    return true
  }
  if (!a || !b || a.kind !== b.kind) {
    return false
  }
  return a.kind === 'repo'
    ? b.kind === 'repo' && a.repoId === b.repoId
    : b.kind === 'folder-workspace' && a.folderWorkspaceId === b.folderWorkspaceId
}

function findWorktreeById(
  worktreesByRepo: Readonly<Record<string, readonly Worktree[]>>,
  worktreeId: string
): Worktree | null {
  for (const list of Object.values(worktreesByRepo)) {
    const found = list.find((wt) => wt.id === worktreeId)
    if (found) {
      return found
    }
  }
  return null
}

function pickDefaultProjectForHost(
  hostId: ExecutionHostId,
  catalog: Pick<NewSessionCatalogSnapshot, 'hosts' | 'repos' | 'folderWorkspaces' | 'projectGroups'>
): NewSessionProjectSelection | null {
  return buildNewSessionProjectOptionsForHost(hostId, catalog)[0]?.selection ?? null
}

export function resolveInitialNewSessionSelection(
  catalog: NewSessionCatalogSnapshot
): NewSessionDraftSelection {
  if (catalog.lockedProjectRepoId) {
    const lockedRepo = catalog.repos.find((repo) => repo.id === catalog.lockedProjectRepoId)
    if (lockedRepo) {
      const hostId = resolveCanonicalHostId(getRepoExecutionHostId(lockedRepo), catalog.hosts)
      return {
        ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
        initialized: true,
        hostId,
        project: { kind: 'repo', repoId: lockedRepo.id }
      }
    }
  }

  if (catalog.activeWorktreeId) {
    const parsed = parseWorkspaceKey(catalog.activeWorktreeId)
    if (parsed?.type === 'folder') {
      const folder = selectFolderWorkspaces(catalog).find(
        (fw) => fw.id === parsed.folderWorkspaceId
      )
      if (folder && !folder.isArchived) {
        const group = catalog.projectGroups.find((g) => g.id === folder.projectGroupId)
        const hostId = resolveCanonicalHostId(
          getFolderWorkspaceHostId(
            folder,
            group ?? { connectionId: folder.connectionId ?? null, executionHostId: null },
            LOCAL_EXECUTION_HOST_ID
          ),
          catalog.hosts
        )
        const matched = buildNewSessionProjectOptionsForHost(hostId, catalog).find(
          (item) =>
            (item.selection.kind === 'folder-workspace' &&
              item.selection.folderWorkspaceId === folder.id) ||
            item.path === folder.folderPath
        )
        if (matched) {
          return {
            ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
            initialized: true,
            hostId,
            project: matched.selection
          }
        }
      }
    } else {
      const activeWorktree = findWorktreeById(
        selectWorktreesByRepo(catalog),
        catalog.activeWorktreeId
      )
      if (activeWorktree) {
        const repo = catalog.repos.find((candidate) => candidate.id === activeWorktree.repoId)
        if (repo && !repo.hiddenAt) {
          const hostId = resolveCanonicalHostId(
            activeWorktree.hostId ?? getRepoExecutionHostId(repo),
            catalog.hosts
          )
          const isGit = isGitRepoKind(repo)
          return {
            ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
            initialized: true,
            hostId,
            project: { kind: 'repo', repoId: repo.id },
            worktreeMode:
              !isGit || activeWorktree.isMainWorktree
                ? { kind: 'local-checkout' }
                : { kind: 'existing-worktree', worktreeId: activeWorktree.id }
          }
        }
      }
    }
  }

  if (catalog.activeRepoId) {
    const activeRepo = catalog.repos.find(
      (candidate) => candidate.id === catalog.activeRepoId && !candidate.hiddenAt
    )
    if (activeRepo) {
      const hostId = resolveCanonicalHostId(getRepoExecutionHostId(activeRepo), catalog.hosts)
      return {
        ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
        initialized: true,
        hostId,
        project: { kind: 'repo', repoId: activeRepo.id }
      }
    }
  }

  const defaultHostId =
    buildNewSessionHostOptions(catalog.hosts)[0]?.hostId ?? LOCAL_EXECUTION_HOST_ID
  return {
    ...EMPTY_NEW_SESSION_DRAFT_SELECTION,
    initialized: true,
    hostId: defaultHostId,
    project: pickDefaultProjectForHost(defaultHostId, catalog)
  }
}

export function selectNewSessionHost(
  previous: NewSessionDraftSelection,
  nextHostId: ExecutionHostId,
  catalog: Pick<NewSessionCatalogSnapshot, 'hosts' | 'repos' | 'folderWorkspaces' | 'projectGroups'>
): NewSessionDraftSelection {
  const canonicalHostId = resolveCanonicalHostId(nextHostId, catalog.hosts)
  if (canonicalHostId === previous.hostId) {
    return previous
  }
  return {
    ...previous,
    initialized: true,
    hostId: canonicalHostId,
    project: pickDefaultProjectForHost(canonicalHostId, catalog),
    worktreeMode: { kind: 'local-checkout' },
    baseBranch: null
  }
}

export function selectNewSessionProject(
  previous: NewSessionDraftSelection,
  nextProject: NewSessionProjectSelection | null
): NewSessionDraftSelection {
  if (projectSelectionsEqual(previous.project, nextProject)) {
    return previous
  }
  return {
    ...previous,
    initialized: true,
    project: nextProject,
    worktreeMode: { kind: 'local-checkout' },
    baseBranch: null
  }
}

export function selectNewSessionWorktreeMode(
  previous: NewSessionDraftSelection,
  nextMode: NewSessionWorktreeMode,
  options: { isGitProject: boolean; defaultBaseBranch?: string | null }
): NewSessionDraftSelection {
  if (!options.isGitProject) {
    if (previous.worktreeMode.kind === 'local-checkout' && previous.baseBranch === null) {
      return previous
    }
    return { ...previous, worktreeMode: { kind: 'local-checkout' }, baseBranch: null }
  }
  if (nextMode.kind === 'new-worktree') {
    return {
      ...previous,
      worktreeMode: nextMode,
      baseBranch: previous.baseBranch ?? options.defaultBaseBranch ?? null
    }
  }
  return { ...previous, worktreeMode: nextMode, baseBranch: null }
}

export function reconcileNewSessionSelection(
  previous: NewSessionDraftSelection,
  catalog: NewSessionCatalogSnapshot
): NewSessionDraftSelection {
  if (!previous.initialized) {
    const initial = resolveInitialNewSessionSelection(catalog)
    return previous.launchSurface === initial.launchSurface
      ? initial
      : { ...initial, launchSurface: previous.launchSurface }
  }

  if (catalog.lockedProjectRepoId) {
    const lockedRepo = catalog.repos.find((repo) => repo.id === catalog.lockedProjectRepoId)
    if (lockedRepo) {
      const hostId = resolveCanonicalHostId(getRepoExecutionHostId(lockedRepo), catalog.hosts)
      const lockedProject: NewSessionProjectSelection = { kind: 'repo', repoId: lockedRepo.id }
      if (previous.hostId !== hostId || !projectSelectionsEqual(previous.project, lockedProject)) {
        return {
          ...previous,
          hostId,
          project: lockedProject,
          worktreeMode: { kind: 'local-checkout' },
          baseBranch: null
        }
      }
    }
  }

  const hostOptions = buildNewSessionHostOptions(catalog.hosts)
  const canonicalHostId = resolveCanonicalHostId(previous.hostId, catalog.hosts)
  const resolvedHostId = hostOptions.some((option) => option.hostId === canonicalHostId)
    ? canonicalHostId
    : (hostOptions[0]?.hostId ?? LOCAL_EXECUTION_HOST_ID)

  const projectsOnHost = buildNewSessionProjectOptionsForHost(resolvedHostId, catalog)
  const matchedProject = previous.project
    ? projectsOnHost.find((item) => projectSelectionsEqual(item.selection, previous.project))
    : undefined

  const nextProject = matchedProject
    ? matchedProject.selection
    : (projectsOnHost[0]?.selection ?? null)
  const projectChanged = !projectSelectionsEqual(previous.project, nextProject)
  const isGit = matchedProject?.isGit ?? projectsOnHost[0]?.isGit ?? false

  let nextWorktreeMode = projectChanged
    ? ({ kind: 'local-checkout' } as const)
    : previous.worktreeMode
  let nextBaseBranch = projectChanged ? null : previous.baseBranch

  if (!isGit && nextWorktreeMode.kind !== 'local-checkout') {
    nextWorktreeMode = { kind: 'local-checkout' }
    nextBaseBranch = null
  } else if (nextWorktreeMode.kind === 'existing-worktree' && nextProject?.kind === 'repo') {
    const targetWorktreeId = nextWorktreeMode.worktreeId
    const repoWorktrees = selectWorktreesByRepo(catalog)[nextProject.repoId] ?? []
    if (!repoWorktrees.some((wt) => wt.id === targetWorktreeId)) {
      nextWorktreeMode = { kind: 'local-checkout' }
    }
  }

  if (
    resolvedHostId === previous.hostId &&
    !projectChanged &&
    nextWorktreeMode === previous.worktreeMode &&
    nextBaseBranch === previous.baseBranch
  ) {
    return previous
  }

  return {
    ...previous,
    hostId: resolvedHostId,
    project: nextProject,
    worktreeMode: nextWorktreeMode,
    baseBranch: nextBaseBranch
  }
}
