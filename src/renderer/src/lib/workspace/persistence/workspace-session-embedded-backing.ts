import { ownWorkspaceKeys } from '@/lib/workspace/ownership/own-workspace-entries'
import { isEmbeddedBrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-embedded'
import { isPersistedEmbeddedOwnerSessionKey } from '../../../../../shared/native-chat/embedded-owner-session-key'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type {
  EmbeddedWorkspaceBacking,
  WorkspaceSessionState
} from '../../../../../shared/workspace-session/workspace-session-state-types'
import { persistedBrowserWorkspaceForSession } from './workspace-session-browser-tabs'
import { sanitizeTerminalTabForSession } from './workspace-session-sanitized-tabs'
import type { WorkspaceSessionSnapshot } from './workspace-session'

/** Build the durable hidden-backing carrier; draft/ownerless records remain runtime-only. */
export function buildEmbeddedBackingByWorktree(
  snapshot: WorkspaceSessionSnapshot
): WorkspaceSessionState['embeddedBackingByWorktree'] {
  const worktreeIds = new Set([
    ...ownWorkspaceKeys(snapshot.tabsByWorktree),
    ...ownWorkspaceKeys(snapshot.browserTabsByWorktree)
  ])
  const entries: [string, EmbeddedWorkspaceBacking][] = []
  for (const worktreeId of worktreeIds) {
    const terminalTabs = (snapshot.tabsByWorktree[worktreeId] ?? [])
      .filter(
        (tab) =>
          isEmbeddedTerminalTab(tab) &&
          isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey)
      )
      .map(sanitizeTerminalTabForSession)
    const browserTabs = (snapshot.browserTabsByWorktree[worktreeId] ?? [])
      .filter(
        (tab) =>
          isEmbeddedBrowserWorkspace(tab) &&
          isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey)
      )
      .map(persistedBrowserWorkspaceForSession)
    if (terminalTabs.length === 0 && browserTabs.length === 0) {
      continue
    }
    const backing: EmbeddedWorkspaceBacking = {}
    if (terminalTabs.length > 0) {
      backing.terminalTabs = terminalTabs
      backing.terminalLayoutsByTabId = Object.fromEntries(
        terminalTabs.flatMap((tab) => {
          const layout = snapshot.terminalLayoutsByTabId[tab.id]
          return layout ? [[tab.id, layout] as const] : []
        })
      )
      const localOnlyScrollbackByTabId = Object.fromEntries(
        terminalTabs.flatMap((tab) => {
          const buffers = snapshot.localOnlyScrollbackByTabId?.[tab.id]
          return buffers ? [[tab.id, buffers] as const] : []
        })
      )
      if (Object.keys(localOnlyScrollbackByTabId).length > 0) {
        backing.localOnlyScrollbackByTabId = localOnlyScrollbackByTabId
      }
    }
    if (browserTabs.length > 0) {
      backing.browserTabs = browserTabs
    }
    entries.push([worktreeId, backing])
  }
  return Object.fromEntries(entries)
}

export function hasEmbeddedBacking(
  backing: WorkspaceSessionState['embeddedBackingByWorktree']
): backing is NonNullable<WorkspaceSessionState['embeddedBackingByWorktree']> {
  return Object.keys(backing ?? {}).length > 0
}
