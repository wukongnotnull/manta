import { isPersistedEmbeddedOwnerSessionKey } from '../native-chat/embedded-owner-session-key'
import type { WorkspaceSessionState } from './workspace-session-state-types'

function appendMissingRows<T extends { id: string }>(
  base: readonly T[] | undefined,
  rows: readonly T[]
): T[] {
  const seen = new Set((base ?? []).map((row) => row.id))
  return [...(base ?? []), ...rows.filter((row) => !seen.has(row.id))]
}

/** Project the durable embedded carrier into the renderer's existing terminal/browser homes. */
export function mergeEmbeddedBackingIntoSession(
  session: WorkspaceSessionState
): WorkspaceSessionState {
  const carrier = session.embeddedBackingByWorktree
  if (!carrier) {
    return session
  }
  const tabsByWorktree = { ...session.tabsByWorktree }
  const browserTabsByWorktree = { ...session.browserTabsByWorktree }
  const terminalLayoutsByTabId = { ...session.terminalLayoutsByTabId }
  const localOnlyScrollbackByTabId = { ...session.localOnlyScrollbackByTabId }
  const terminalTabIds = new Set<string>()
  let changed = false

  for (const [worktreeId, backing] of Object.entries(carrier)) {
    const terminalRows = (backing.terminalTabs ?? []).filter(
      (row) =>
        row.embeddedIn === 'native-chat-side-panel' &&
        isPersistedEmbeddedOwnerSessionKey(row.embeddedOwnerSessionKey)
    )
    for (const row of terminalRows) {
      terminalTabIds.add(row.id)
    }
    if (terminalRows.length > 0) {
      const nextRows = appendMissingRows(tabsByWorktree[worktreeId], terminalRows)
      if (nextRows.length !== (tabsByWorktree[worktreeId] ?? []).length) {
        tabsByWorktree[worktreeId] = nextRows
        changed = true
      }
    }

    const browserRows = (backing.browserTabs ?? []).filter(
      (row) =>
        row.embeddedIn === 'native-chat-side-panel' &&
        isPersistedEmbeddedOwnerSessionKey(row.embeddedOwnerSessionKey)
    )
    if (browserRows.length > 0) {
      const nextRows = appendMissingRows(browserTabsByWorktree[worktreeId], browserRows)
      if (nextRows.length !== (browserTabsByWorktree[worktreeId] ?? []).length) {
        browserTabsByWorktree[worktreeId] = nextRows
        changed = true
      }
    }

    for (const [tabId, layout] of Object.entries(backing.terminalLayoutsByTabId ?? {})) {
      if (terminalTabIds.has(tabId) && !Object.hasOwn(terminalLayoutsByTabId, tabId)) {
        terminalLayoutsByTabId[tabId] = layout
        changed = true
      }
    }
    for (const [tabId, buffers] of Object.entries(backing.localOnlyScrollbackByTabId ?? {})) {
      if (terminalTabIds.has(tabId) && !Object.hasOwn(localOnlyScrollbackByTabId, tabId)) {
        localOnlyScrollbackByTabId[tabId] = buffers
        changed = true
      }
    }
  }

  if (!changed) {
    return session
  }
  return {
    ...session,
    tabsByWorktree,
    browserTabsByWorktree,
    terminalLayoutsByTabId,
    localOnlyScrollbackByTabId
  }
}
