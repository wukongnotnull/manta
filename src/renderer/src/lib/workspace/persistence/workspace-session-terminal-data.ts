import type { WorkspaceSessionState } from '../../../../../shared/workspace-session/workspace-session-state-types'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { getIndexedRepoMap } from '../../../store/repos/repository-catalog-index'
import { getIndexedLastWorktreeRepoId, hasAnySshRepo } from './workspace-session-terminal-indexes'
import { getRepoSshConnectionId } from '../../../../../shared/execution-host/execution-host'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { WorkspaceSessionSnapshot } from './workspace-session'

export function buildTerminalSessionData(
  snapshot: WorkspaceSessionSnapshot
): Pick<WorkspaceSessionState, 'activeWorktreeIdsOnShutdown' | 'remoteSessionIdsByTabId'> {
  const tabsByWorktree = snapshot.tabsByWorktree

  // Why: use ptyIdsByTabId (live PTYs), not tab.ptyId, which sleep preserves as a wake hint and would revive slept worktrees as active.
  const ptyIdsByTabId = snapshot.ptyIdsByTabId
  const hasLivePty = (tabId: string): boolean => (ptyIdsByTabId[tabId]?.length ?? 0) > 0

  // Why: relay reconnect keeps lastKnown but clears tab.ptyId; the !tab.ptyId guard excludes slept tabs (which keep ptyId as a wake hint).
  const lastKnown = snapshot.lastKnownRelayPtyIdByTabId
  // During fresh hydration reconnect maps alone retain relay handles after live/tab bindings clear (#17743); omitting them republishes temporary absence over surviving sessions.
  const pendingReconnect = snapshot.pendingReconnectPtyIdByTabId ?? {}
  const deferredSshSessions = snapshot.deferredSshSessionIdsByTabId ?? {}
  const restoredSessionId = (tabId: string): string | undefined =>
    lastKnown[tabId] || pendingReconnect[tabId] || deferredSshSessions[tabId]
  type ReconnectTab = { id: string; ptyId: string | null; embeddedIn?: 'native-chat-side-panel' }
  const hasReconnectableSession = (tab: ReconnectTab): boolean =>
    !isEmbeddedTerminalTab(tab) &&
    (hasLivePty(tab.id) || (!tab.ptyId && Boolean(restoredSessionId(tab.id))))

  const activeWorktreeIdsOnShutdown = Object.entries(tabsByWorktree)
    .filter(([, tabs]) => tabs.some(hasReconnectableSession))
    .map(([worktreeId]) => worktreeId)

  if (!hasAnySshRepo(snapshot.repos)) {
    return {
      activeWorktreeIdsOnShutdown,
      remoteSessionIdsByTabId: undefined
    }
  }
  const repoById = getIndexedRepoMap(snapshot.repos)
  const worktreeRepoIdById = getIndexedLastWorktreeRepoId(snapshot.worktreesByRepo)

  // Derive reconnect targets locally with preindexed ownership; fragile synchronous IPC can drop under shutdown pressure, while per-tab catalog rescans delay quit.
  const remoteSessionIdsByTabId: Record<string, string> = {}
  for (const [worktreeId, tabs] of Object.entries(tabsByWorktree)) {
    // Cold-start SSH listings can be absent; the composite worktree id still names its repo.
    const repo = repoById.get(
      worktreeRepoIdById.get(worktreeId) ?? getRepoIdFromWorktreeId(worktreeId)
    )
    // Legacy connectionId and ssh:<target> ownership both name an SSH repo.
    if (!repo || !getRepoSshConnectionId(repo)) {
      continue
    }
    for (const tab of tabs) {
      if (!hasReconnectableSession(tab)) {
        continue
      }
      const sessionId = tab.ptyId || restoredSessionId(tab.id)
      if (sessionId) {
        remoteSessionIdsByTabId[tab.id] = sessionId
      }
    }
  }

  return {
    activeWorktreeIdsOnShutdown,
    remoteSessionIdsByTabId:
      Object.keys(remoteSessionIdsByTabId).length > 0 ? remoteSessionIdsByTabId : undefined
  }
}
