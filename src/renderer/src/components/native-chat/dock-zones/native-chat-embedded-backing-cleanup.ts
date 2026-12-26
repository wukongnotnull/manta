import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { isEmbeddedBrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-embedded'
import { isPersistedEmbeddedOwnerSessionKey } from '../../../../../shared/native-chat/embedded-owner-session-key'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import type { ChatDockLayout, NativeChatSidePanelKind } from './chat-dock-layout-state'

type EmbeddedBackingCleanupState = {
  chatDockLayoutBySessionId: Record<string, ChatDockLayout>
  tabsByWorktree: Record<string, readonly TerminalTab[]>
  browserTabsByWorktree: Record<string, readonly BrowserWorkspace[]>
}

function dockLayoutHasKind(
  layout: ChatDockLayout | undefined,
  kind: NativeChatSidePanelKind
): boolean {
  return Object.values(layout?.zones ?? {}).some((zone) =>
    zone.tabs.some((tab) => tab.kind === kind)
  )
}

/** Backing whose durable owner no longer has a dock tab of its kind is unreachable residue. */
export function orphanedNativeChatEmbeddedBacking(state: EmbeddedBackingCleanupState): {
  terminalTabIds: string[]
  browserWorkspaceIds: string[]
} {
  const terminalTabIds: string[] = []
  const browserWorkspaceIds: string[] = []
  for (const tabs of ownWorkspaceValues(state.tabsByWorktree)) {
    for (const tab of tabs) {
      if (
        !isEmbeddedTerminalTab(tab) ||
        !isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey)
      ) {
        continue
      }
      if (
        !dockLayoutHasKind(state.chatDockLayoutBySessionId[tab.embeddedOwnerSessionKey], 'terminal')
      ) {
        terminalTabIds.push(tab.id)
      }
    }
  }
  for (const workspaces of ownWorkspaceValues(state.browserTabsByWorktree)) {
    for (const workspace of workspaces) {
      if (
        !isEmbeddedBrowserWorkspace(workspace) ||
        !isPersistedEmbeddedOwnerSessionKey(workspace.embeddedOwnerSessionKey)
      ) {
        continue
      }
      if (
        !dockLayoutHasKind(
          state.chatDockLayoutBySessionId[workspace.embeddedOwnerSessionKey],
          'browser'
        )
      ) {
        browserWorkspaceIds.push(workspace.id)
      }
    }
  }
  return { terminalTabIds, browserWorkspaceIds }
}

function embeddedTerminalRowsForSession(sessionKey: string): TerminalTab[] {
  return ownWorkspaceValues(useAppStore.getState().tabsByWorktree).flatMap((tabs) =>
    tabs.filter((tab) => isEmbeddedTerminalTab(tab) && tab.embeddedOwnerSessionKey === sessionKey)
  )
}

function embeddedBrowserWorkspacesForSession(sessionKey: string): BrowserWorkspace[] {
  return ownWorkspaceValues(useAppStore.getState().browserTabsByWorktree).flatMap((workspaces) =>
    workspaces.filter(
      (workspace) =>
        isEmbeddedBrowserWorkspace(workspace) && workspace.embeddedOwnerSessionKey === sessionKey
    )
  )
}

function closeEmbeddedTerminal(tabId: string): void {
  closeTerminalTab(tabId, {
    reason: 'user',
    skipRunningProcessConfirm: true,
    captureRecentlyClosed: false
  })
}

/** Permanent chat deletion retires the whole owner-keyed dock footprint, not only the open tab's view. */
export function retireNativeChatSessionEmbeddedBacking(sessionKey: string): void {
  appStoreActions.deleteChatDockLayout(sessionKey)
  for (const row of embeddedTerminalRowsForSession(sessionKey)) {
    closeEmbeddedTerminal(row.id)
  }
  for (const workspace of embeddedBrowserWorkspacesForSession(sessionKey)) {
    useAppStore.getState().closeBrowserTab(workspace.id, { reason: 'cleanup' })
  }
}

/** Startup housekeeping for backing left behind by a deletion this window did not perform. */
export function cleanupOrphanedNativeChatEmbeddedBacking(): void {
  const orphans = orphanedNativeChatEmbeddedBacking(useAppStore.getState())
  for (const tabId of orphans.terminalTabIds) {
    closeEmbeddedTerminal(tabId)
  }
  for (const workspaceId of orphans.browserWorkspaceIds) {
    useAppStore.getState().closeBrowserTab(workspaceId, { reason: 'cleanup' })
  }
}
