import { closeSessionWithExtensionTabs } from '@/components/native-chat/dock-zones/extension-session-close'
import { useArchiveSession } from '@/lib/agent-session/archive/use-archive-session'
import { useCallback } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import type { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import {
  workspaceTabById,
  workspaceTabs
} from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { openSessionInSplit } from '@/lib/workspace/split-view/open-session-in-split'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import type { SessionRowMenuActions } from './project-session-row-menu-items'

/** What the session menu does, shared by the sidebar row and a split pane's header. */
export function useSessionRowMenuActions({
  worktreeId,
  worktreePath,
  tabId,
  paneKey,
  isUnread,
  title,
  workspaceName,
  onRename,
  onActivate,
  onDeleteChat
}: {
  worktreeId: string
  worktreePath: string | undefined
  /** The terminal or chat tab the session runs in. */
  tabId: string
  paneKey: string
  title: string
  workspaceName?: string
  isUnread: boolean
  onRename: () => void
  onActivate: () => void
  onDeleteChat: ReturnType<typeof useDeleteOrcaChat>
}): SessionRowMenuActions {
  const onArchive = useArchiveSession({ worktreeId, tabId, paneKey, title, workspaceName })
  const structuredTab = useAppStoreEntry('unifiedTabsByWorktree', worktreeId, (tabs) => {
    const tab = workspaceTabById(tabs, tabId)
    return tab?.contentType === 'agent-session' ? tab : undefined
  })

  const handleCloseSession = useCallback(() => {
    const state = useAppStore.getState()
    if (structuredTab) {
      void closeSessionWithExtensionTabs(structuredTab)
      return
    }
    const matching = (workspaceTabs(state.unifiedTabsByWorktree, worktreeId) ?? []).find(
      (tab) => tab.id === tabId || tab.entityId === tabId
    )
    if (matching?.contentType === 'agent-session') {
      void closeSessionWithExtensionTabs(matching)
      return
    }
    closeTerminalTab(matching?.entityId ?? tabId, { reason: 'user' })
  }, [tabId, structuredTab, worktreeId])

  const handleDeleteSession = useCallback(async () => {
    if (!structuredTab) {
      handleCloseSession()
      return
    }
    const state = useAppStore.getState()
    const hostId = structuredAgentSessionOwnerForTab(state, structuredTab) ?? 'local'
    const deleted = await onDeleteChat({ hostId, sessionId: structuredTab.entityId })
    if (deleted) {
      useAppStore.getState().closeUnifiedTab(structuredTab.id)
    }
  }, [handleCloseSession, onDeleteChat, structuredTab])

  const handleOpenTerminalInWorktree = useCallback(() => {
    const state = useAppStore.getState()
    state.setActiveView('terminal')
    activateAndRevealWorktree(worktreeId, { providesInitialSurface: true })
    state.createTab(worktreeId)
  }, [worktreeId])

  return {
    worktreeId,
    worktreePath,
    paneKey,
    unifiedTabId: structuredTab?.id,
    sessionEntityId: structuredTab?.entityId,
    isPinned: structuredTab?.isPinned === true,
    isUnread,
    onRename,
    onOpenInSplit: () => openSessionInSplit({ worktreeId, tabId, activate: onActivate }),
    onOpenTerminal: handleOpenTerminalInWorktree,
    onClose: handleCloseSession,
    onArchive,
    onDelete: () => void handleDeleteSession()
  }
}
