import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { isEmbeddedBrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-embedded'
import {
  isPersistedEmbeddedOwnerSessionKey,
  parseEmbeddedOwnerSessionKey
} from '../../../../../shared/native-chat/embedded-owner-session-key'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import type { ChatDockLayout } from './chat-dock-layout-state'
import { parseExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

type EmbeddedBackingCleanupState = {
  chatDockLayoutBySessionId: Record<string, ChatDockLayout>
  tabsByWorktree: Record<string, readonly TerminalTab[]>
  browserTabsByWorktree: Record<string, readonly BrowserWorkspace[]>
}

/** Durable owner sessions named by dock layouts or backing; drafts never reach the host catalog. */
export function persistedNativeChatEmbeddedOwnerSessions(
  state: EmbeddedBackingCleanupState
): Map<string, Map<string, string>> {
  const owners = new Map<string, Map<string, string>>()
  const add = (sessionKey: unknown): void => {
    const parsed = parseEmbeddedOwnerSessionKey(sessionKey)
    if (!parsed) {
      return
    }
    let sessions = owners.get(parsed.hostId)
    if (!sessions) {
      sessions = new Map()
      owners.set(parsed.hostId, sessions)
    }
    sessions.set(parsed.sessionId, parsed.sessionKey)
  }
  for (const sessionKey of Object.keys(state.chatDockLayoutBySessionId)) {
    add(sessionKey)
  }
  for (const tabs of ownWorkspaceValues(state.tabsByWorktree)) {
    for (const tab of tabs) {
      if (
        isEmbeddedTerminalTab(tab) &&
        isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey)
      ) {
        add(tab.embeddedOwnerSessionKey)
      }
    }
  }
  for (const workspaces of ownWorkspaceValues(state.browserTabsByWorktree)) {
    for (const workspace of workspaces) {
      if (
        isEmbeddedBrowserWorkspace(workspace) &&
        isPersistedEmbeddedOwnerSessionKey(workspace.embeddedOwnerSessionKey)
      ) {
        add(workspace.embeddedOwnerSessionKey)
      }
    }
  }
  return owners
}

export type NativeChatEmbeddedOwnerPresenceProbe = (
  hostId: string,
  sessionIds: readonly string[]
) => Promise<ReadonlySet<string> | null>

function targetForPresenceHost(hostId: string): RuntimeClientTarget | null {
  const host = parseExecutionHostId(hostId)
  if (host?.kind === 'local') {
    return { kind: 'local' }
  }
  return host?.kind === 'runtime'
    ? { kind: 'environment', environmentId: host.environmentId }
    : null
}

export async function probeNativeChatEmbeddedOwnerPresence(
  hostId: string,
  sessionIds: readonly string[]
): Promise<ReadonlySet<string> | null> {
  const target = targetForPresenceHost(hostId)
  if (!target) {
    return null
  }
  const ids = [...new Set(sessionIds)]
  const chunks: string[][] = []
  for (let start = 0; start < ids.length; start += 256) {
    chunks.push(ids.slice(start, start + 256))
  }
  try {
    const replies = await Promise.all(
      chunks.map((chunk) =>
        callRuntimeRpc<{ existingSessionIds?: unknown }>(
          target,
          'agentSession.sessionPresence',
          { sessionIds: chunk },
          { background: true, timeoutMs: 10_000 }
        )
      )
    )
    if (replies.some((result) => !Array.isArray(result.existingSessionIds))) {
      return null
    }
    return new Set(
      replies.flatMap((result) =>
        Array.isArray(result.existingSessionIds)
          ? result.existingSessionIds.filter((id): id is string => typeof id === 'string')
          : []
      )
    )
  } catch {
    return null
  }
}

/** Only a host-catalog absence proves backing orphaned; missing or corrupt layout data alone does not. */
export function orphanedNativeChatEmbeddedBacking(
  state: EmbeddedBackingCleanupState,
  deletedOwnerSessionKeys: ReadonlySet<string>
): {
  terminalTabIds: string[]
  browserWorkspaceIds: string[]
} {
  const terminalTabIds: string[] = []
  const browserWorkspaceIds: string[] = []
  for (const tabs of ownWorkspaceValues(state.tabsByWorktree)) {
    for (const tab of tabs) {
      if (
        isEmbeddedTerminalTab(tab) &&
        isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey) &&
        deletedOwnerSessionKeys.has(tab.embeddedOwnerSessionKey)
      ) {
        terminalTabIds.push(tab.id)
      }
    }
  }
  for (const workspaces of ownWorkspaceValues(state.browserTabsByWorktree)) {
    for (const workspace of workspaces) {
      if (
        isEmbeddedBrowserWorkspace(workspace) &&
        isPersistedEmbeddedOwnerSessionKey(workspace.embeddedOwnerSessionKey) &&
        deletedOwnerSessionKeys.has(workspace.embeddedOwnerSessionKey)
      ) {
        browserWorkspaceIds.push(workspace.id)
      }
    }
  }
  return { terminalTabIds, browserWorkspaceIds }
}

function closeEmbeddedTerminal(tabId: string): void {
  closeTerminalTab(tabId, {
    reason: 'user',
    skipRunningProcessConfirm: true,
    captureRecentlyClosed: false
  })
}

/** Authoritative deletion retires the whole owner-keyed dock footprint, not only an open tab's view. */
export function cleanupOrphanedNativeChatEmbeddedBacking(
  deletedOwnerSessionKeys: ReadonlySet<string>
): void {
  if (deletedOwnerSessionKeys.size === 0) {
    return
  }
  for (const sessionKey of deletedOwnerSessionKeys) {
    if (typeof window !== 'undefined') {
      void window.api?.plugins?.deleteExtensionTabSession?.(sessionKey).catch(() => {
        console.warn('Could not clear deleted session extension state')
      })
    }
    appStoreActions.deleteChatDockLayout(sessionKey)
  }
  const orphans = orphanedNativeChatEmbeddedBacking(useAppStore.getState(), deletedOwnerSessionKeys)
  for (const tabId of orphans.terminalTabIds) {
    closeEmbeddedTerminal(tabId)
  }
  for (const workspaceId of orphans.browserWorkspaceIds) {
    useAppStore.getState().closeBrowserTab(workspaceId, { reason: 'cleanup' })
  }
}

/** Permanent chat deletion retires the whole owner-keyed dock footprint, not only the open tab's view. */
export function retireNativeChatSessionEmbeddedBacking(sessionKey: string): void {
  cleanupOrphanedNativeChatEmbeddedBacking(new Set([sessionKey]))
}
