import type { WorkspaceSessionState } from '../../../shared/workspace-session/workspace-session-state-types'

export type WorkspaceSessionWorktreeReferenceKind =
  | 'none'
  | 'direct'
  | 'owner-keyed'
  | 'owner-keyed-row-arrays'
  | 'owner-keyed-browser-row-arrays'
  | 'embedded-backing'
  | 'worktree-id-array'
  | 'row-record'
  | 'row-arrays'
  | 'browser-row-arrays'

/** Classify every persisted session field for worktree ownership tracking. */
export const WORKSPACE_SESSION_WORKTREE_REFERENCE_KIND = {
  activeRepoId: 'none',
  activeWorkspaceKey: 'direct',
  activeWorkspaceExecutionHostId: 'none',
  activeWorktreeId: 'direct',
  activeTabId: 'none',
  tabsByWorktree: 'owner-keyed-row-arrays',
  embeddedBackingByWorktree: 'embedded-backing',
  terminalLayoutsByTabId: 'none',
  localOnlyScrollbackByTabId: 'none',
  activeWorktreeIdsOnShutdown: 'worktree-id-array',
  openFilesByWorktree: 'owner-keyed-row-arrays',
  activeFileIdByWorktree: 'owner-keyed',
  markdownFrontmatterVisible: 'none',
  browserTabsByWorktree: 'owner-keyed-browser-row-arrays',
  browserPagesByWorkspace: 'browser-row-arrays',
  activeBrowserTabIdByWorktree: 'owner-keyed',
  clientHostedBrowserPagesByWorktree: 'owner-keyed',
  clientHostedBrowserCloseIntentsByEnvironment: 'row-arrays',
  pairedTerminalTabCloseIntentsByEnvironment: 'row-arrays',
  activeTabTypeByWorktree: 'owner-keyed',
  chatDockLayoutBySessionId: 'none',
  browserUrlHistory: 'none',
  workspaceDocHistory: 'none',
  activeTabIdByWorktree: 'owner-keyed',
  unifiedTabs: 'owner-keyed-row-arrays',
  tabGroups: 'owner-keyed-row-arrays',
  tabGroupLayouts: 'owner-keyed',
  activeGroupIdByWorktree: 'owner-keyed',
  activeConnectionIdsAtShutdown: 'none',
  remoteSessionIdsByTabId: 'none',
  desktopRelayOwnerByTabId: 'none',
  desktopRelayAdoptionVersion: 'none',
  lastVisitedAtByWorktreeId: 'owner-keyed',
  tabListChangedAtByWorktree: 'owner-keyed',
  defaultTerminalTabsAppliedByWorktreeId: 'owner-keyed',
  sleepingAgentSessionsByPaneKey: 'row-record',
  terminalPtyIncarnationsByPaneKey: 'none',
  terminalTopologyRevisionByRepoId: 'none',
  terminalSurfaceTombstonesByPaneKey: 'row-record',
  closedTerminalTabTombstonesByTabId: 'row-record',
  closedTerminalPanesByPaneKey: 'row-record'
} as const satisfies Record<keyof WorkspaceSessionState, WorkspaceSessionWorktreeReferenceKind>
