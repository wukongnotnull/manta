import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { ExecutionHostRegistryEntry } from '../../../../shared/execution-host/execution-host-registry-entry'
import { isMergedAwayExecutionHost } from '../../../../shared/execution-host/managed-orcad-execution-host'
import { isEphemeralVmRuntimeEnvironment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import { getFolderWorkspaceHostId } from '../../../../shared/sidebar-list/hosts/folder-workspace-host-id'
import { selectFolderWorkspaces } from '@/store/workspaces/catalog/workspace-record-fields'
import type {
  NewSessionCatalogSnapshot,
  NewSessionHostOption,
  NewSessionProjectOption,
  NewSessionProjectSelection
} from './new-session-selector-types'

export function hostMatchesEntry(
  candidateHostId: ExecutionHostId,
  entry: ExecutionHostRegistryEntry
): boolean {
  return candidateHostId === entry.id || (entry.aliasHostIds?.includes(candidateHostId) ?? false)
}

export function resolveCanonicalHostId(
  hostId: ExecutionHostId,
  hosts: readonly ExecutionHostRegistryEntry[]
): ExecutionHostId {
  const matched = hosts.find(
    (entry) => !isMergedAwayExecutionHost(entry) && hostMatchesEntry(hostId, entry)
  )
  return matched?.id ?? hostId
}

export function buildNewSessionHostOptions(
  hosts: readonly ExecutionHostRegistryEntry[]
): NewSessionHostOption[] {
  const visible = hosts.filter(
    (entry) =>
      !isMergedAwayExecutionHost(entry) &&
      !isEphemeralVmRuntimeEnvironment({ source: entry.source })
  )
  const localFirst = [...visible].sort((a, b) => {
    if (a.id === LOCAL_EXECUTION_HOST_ID && b.id !== LOCAL_EXECUTION_HOST_ID) {
      return -1
    }
    if (b.id === LOCAL_EXECUTION_HOST_ID && a.id !== LOCAL_EXECUTION_HOST_ID) {
      return 1
    }
    return 0
  })

  return localFirst.map((entry) => {
    const isLocal = entry.id === LOCAL_EXECUTION_HOST_ID
    const isConnected = isLocal || entry.health === 'local' || entry.health === 'available'
    const isConnecting = !isLocal && entry.health === 'connecting'
    const parsed = parseExecutionHostId(entry.id)
    const connectAction =
      isLocal || isConnected
        ? null
        : parsed?.kind === 'ssh'
          ? { kind: 'ssh' as const, targetId: parsed.targetId }
          : parsed?.kind === 'runtime'
            ? { kind: 'runtime' as const, environmentId: parsed.environmentId }
            : null
    return {
      hostId: entry.id,
      entry,
      isLocal,
      isConnected,
      isConnecting,
      connectAction
    }
  })
}

export function buildNewSessionProjectOptionsForHost(
  hostId: ExecutionHostId,
  catalog: Pick<NewSessionCatalogSnapshot, 'hosts' | 'repos' | 'folderWorkspaces' | 'projectGroups'>
): NewSessionProjectOption[] {
  const canonicalHostId = resolveCanonicalHostId(hostId, catalog.hosts)
  const hostEntry = catalog.hosts.find((entry) => entry.id === canonicalHostId)
  const matchesSelectedHost = (candidate: ExecutionHostId): boolean =>
    hostEntry ? hostMatchesEntry(candidate, hostEntry) : candidate === canonicalHostId

  const options: NewSessionProjectOption[] = []
  const seenPaths = new Set<string>()

  for (const repo of catalog.repos) {
    if (repo.hiddenAt) {
      continue
    }
    if (!matchesSelectedHost(getRepoExecutionHostId(repo))) {
      continue
    }
    const selection: NewSessionProjectSelection = { kind: 'repo', repoId: repo.id }
    options.push({
      key: `repo:${repo.id}`,
      selection,
      hostId: canonicalHostId,
      displayName: repo.displayName,
      path: repo.path,
      isGit: isGitRepoKind(repo),
      badgeColor: repo.badgeColor,
      repo
    })
    seenPaths.add(repo.path)
  }

  const groupById = new Map(catalog.projectGroups.map((group) => [group.id, group]))
  for (const folderWorkspace of selectFolderWorkspaces(catalog)) {
    if (folderWorkspace.isArchived) {
      continue
    }
    const group = groupById.get(folderWorkspace.projectGroupId)
    const folderHostId = getFolderWorkspaceHostId(
      folderWorkspace,
      group ?? { connectionId: folderWorkspace.connectionId ?? null, executionHostId: null },
      LOCAL_EXECUTION_HOST_ID
    )
    if (!matchesSelectedHost(folderHostId) || seenPaths.has(folderWorkspace.folderPath)) {
      continue
    }
    const selection: NewSessionProjectSelection = {
      kind: 'folder-workspace',
      folderWorkspaceId: folderWorkspace.id
    }
    options.push({
      key: `folder:${folderWorkspace.id}`,
      selection,
      hostId: canonicalHostId,
      displayName: folderWorkspace.name,
      path: folderWorkspace.folderPath,
      isGit: false,
      folderWorkspace
    })
  }

  return options
}
