import { pruneLocalTerminalScrollbackBuffers } from '../../../../../shared/workspace-session/workspace-session-terminal-buffers'
import type { WorkspaceSessionState } from '../../../../../shared/workspace-session/workspace-session-state-types'
import type { WorkspaceSessionSnapshot } from './workspace-session'

/** Prune the renderer's combined in-memory terminal homes before they are split into visible and embedded persistence homes. */
export function pruneSnapshotTerminalScrollback(
  snapshot: WorkspaceSessionSnapshot
): Pick<WorkspaceSessionState, 'terminalLayoutsByTabId' | 'localOnlyScrollbackByTabId'> {
  const pruned = pruneLocalTerminalScrollbackBuffers(
    {
      activeRepoId: snapshot.activeRepoId,
      activeWorktreeId: snapshot.activeWorktreeId,
      activeTabId: snapshot.activeTabId,
      tabsByWorktree: snapshot.tabsByWorktree,
      terminalLayoutsByTabId: snapshot.terminalLayoutsByTabId,
      localOnlyScrollbackByTabId: snapshot.localOnlyScrollbackByTabId
    },
    snapshot.repos
  )
  return {
    terminalLayoutsByTabId: pruned.terminalLayoutsByTabId,
    localOnlyScrollbackByTabId: pruned.localOnlyScrollbackByTabId ?? {}
  }
}
