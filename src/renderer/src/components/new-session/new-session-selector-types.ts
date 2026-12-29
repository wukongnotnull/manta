import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { ExecutionHostRegistryEntry } from '../../../../shared/execution-host/execution-host-registry-entry'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { ProjectGroup } from '../../../../shared/project/groups/project-group-types'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'

export type NewSessionProjectSelection =
  | { kind: 'repo'; repoId: string }
  | { kind: 'folder-workspace'; folderWorkspaceId: string }

export type NewSessionWorktreeMode =
  | { kind: 'local-checkout' }
  | { kind: 'new-worktree' }
  | { kind: 'existing-worktree'; worktreeId: string }

/** 'default' follows the agent default surface setting; 'chat'/'terminal' are per-draft overrides. */
export type NewSessionLaunchSurface = 'chat' | 'terminal' | 'default'

export type NewSessionDraftSelection = {
  initialized: boolean
  hostId: ExecutionHostId
  project: NewSessionProjectSelection | null
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  launchSurface: NewSessionLaunchSurface
  agent: TuiAgent | null
  options: Record<string, string>
  modelLabel?: string
}

export type NewSessionHostOption = {
  hostId: ExecutionHostId
  entry: ExecutionHostRegistryEntry
  isLocal: boolean
  isConnected: boolean
  isConnecting: boolean
  connectAction:
    | { kind: 'ssh'; targetId: string }
    | { kind: 'runtime'; environmentId: string }
    | null
}

export type NewSessionProjectOption = {
  key: string
  selection: NewSessionProjectSelection
  hostId: ExecutionHostId
  displayName: string
  path: string
  isGit: boolean
  badgeColor?: string
  repo?: Repo
  folderWorkspace?: FolderWorkspace
}

export type NewSessionCatalogSnapshot = {
  hosts: readonly ExecutionHostRegistryEntry[]
  repos: readonly Repo[]
  folderWorkspaces: readonly FolderWorkspace[]
  projectGroups: readonly ProjectGroup[]
  worktreesByRepo: Readonly<Record<string, readonly Worktree[]>>
  activeWorktreeId: string | null
  activeRepoId: string | null
  lockedProjectRepoId?: string | null
}
