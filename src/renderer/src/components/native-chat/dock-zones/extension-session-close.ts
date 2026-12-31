import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store'
import { clearDiscardedSession, confirmDiscardSessionChanges } from './extension-tab-actions'

function sessionKey(tab: Tab): string {
  return tab.contentType === 'room'
    ? `room:${tab.entityId}`
    : `${structuredAgentSessionOwnerForTab(useAppStore.getState(), tab)}:${tab.entityId}`
}

export async function closeSessionWithExtensionTabs(
  tab: Tab,
  options?: {
    canClose?: (active: Tab) => boolean
    onClosed?: () => void
  }
): Promise<void> {
  const key = sessionKey(tab)
  const confirmation = confirmDiscardSessionChanges(key)
  if (confirmation && !(await confirmation)) {
    return
  }
  // A close prompt must not transfer to another host or a reused tab ID.
  const live = useAppStore
    .getState()
    .unifiedTabsByWorktree[tab.worktreeId]?.find((item) => item.id === tab.id)
  if (
    !live ||
    live.contentType !== tab.contentType ||
    (confirmation && live.createdAt !== tab.createdAt) ||
    sessionKey(live) !== key ||
    options?.canClose?.(live) === false
  ) {
    return
  }
  if (appStoreActions.closeUnifiedTab(tab.id)) {
    if (confirmation) {
      clearDiscardedSession(key)
    }
    options?.onClosed?.()
  }
}
