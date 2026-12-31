import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { isStructuredTab } from '../../../../../shared/agent-session/view/structured-agent-session-tab'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { DOCK_ZONE_IDS, type ChatDockLayout } from './chat-dock-layout-state'
import { terminalSessionDockKey } from './chat-dock-session-key'

const pending = new Map<string, ChatDockLayout>()
export function rememberExtensionTabDraft(creationId: string): void {
  const layout = useAppStore.getState().chatDockLayoutBySessionId['new-session']
  if (
    !layout ||
    !DOCK_ZONE_IDS.some((zone) => layout.zones[zone]?.tabs.some((t) => t.kind === 'extension'))
  ) {
    return
  }
  pending.clear()
  pending.set(creationId, layout)
}
export function transferExtensionTabDraft(
  creationId: string,
  worktreeId: string,
  tabId: string | null
): void {
  const draft = pending.get(creationId)
  pending.delete(creationId)
  const state = useAppStore.getState()
  if (!draft || draft !== state.chatDockLayoutBySessionId['new-session'] || !tabId) {
    return
  }
  const owner = state.unifiedTabsByWorktree[worktreeId]?.find(
    (t) => t.id === tabId || t.entityId === tabId
  )
  if (!owner) {
    return
  }
  const session =
    owner.contentType === 'terminal'
      ? terminalSessionDockKey(owner.entityId)
      : isStructuredTab(owner)
        ? `${structuredAgentSessionOwnerForTab(state, owner)}:${owner.entityId}`
        : null
  if (!session) {
    return
  }
  for (const zone of DOCK_ZONE_IDS) {
    const from = draft.zones[zone]
    if (!from) {
      continue
    }
    const tabs = from.tabs.filter((t) => t.kind === 'extension')
    for (const tab of tabs) {
      appStoreActions.openChatDockExtension(session, tab.id, zone)
      appStoreActions.closeChatDockTab('new-session', tab.id)
    }
    if (tabs.some((t) => t.id === from.activeTabId) && from.activeTabId) {
      appStoreActions.setChatDockZoneActive(session, zone, from.activeTabId)
    }
    if (tabs.length && draft.sizes[zone] !== undefined) {
      appStoreActions.setChatDockZoneSize(session, zone, draft.sizes[zone])
    }
  }
  if (
    draft.expandedZone &&
    draft.zones[draft.expandedZone]?.tabs.some((t) => t.kind === 'extension')
  ) {
    appStoreActions.setChatDockExpandedZone(session, draft.expandedZone)
  }
  if (!draft.visible) {
    appStoreActions.setChatDockVisible(session, false)
  }
  void window.api?.plugins?.deleteExtensionTabSession?.('new-session').catch(() => {
    console.warn('Could not clear temporary extension state')
  })
}
