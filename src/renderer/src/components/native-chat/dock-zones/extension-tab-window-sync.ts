import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import {
  persistChatDockLayout,
  restoreChatDockLayout
} from '@/lib/workspace/persistence/workspace-session-chat-dock'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { readRecordChanges } from '@/store/record-transitions/keyed-record-change-reads'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { persistedChatDockLayoutSchema } from '../../../../../shared/workspace-session/chat-dock-layout-schema'
import { DOCK_ZONE_IDS, type ChatDockLayout } from './chat-dock-layout-state'

function hasExtensionTab(layout: ChatDockLayout | undefined): boolean {
  return DOCK_ZONE_IDS.some((zone) =>
    layout?.zones[zone]?.tabs.some((tab) => tab.kind === 'extension')
  )
}

/** A returning chat can join an already active workspace without triggering session hydration. */
export function syncExtensionTabLayouts(): () => void {
  if (isWebClientLocation() || typeof BroadcastChannel === 'undefined') {
    return () => {}
  }
  const channel = new BroadcastChannel('manta.extension-tab-layouts')
  let previous = useAppStore.getState().chatDockLayoutBySessionId
  let receiving = false
  const unsubscribe = subscribeAppStoreKeys(['chatDockLayoutBySessionId'], () => {
    const current = useAppStore.getState().chatDockLayoutBySessionId
    const before = previous
    previous = current
    if (receiving) {
      return
    }
    const changes = readRecordChanges(current, before)
    if (changes?.kind !== 'addressed') {
      return
    }
    for (const sessionKey of changes.keys) {
      const layout = current[sessionKey]
      if (
        sessionKey === 'new-session' ||
        (!hasExtensionTab(layout) && !hasExtensionTab(before[sessionKey]))
      ) {
        continue
      }
      channel.postMessage({ sessionKey, layout: layout ? persistChatDockLayout(layout) : null })
    }
  })
  channel.onmessage = ({ data }) => {
    const sessionKey = data?.sessionKey
    if (typeof sessionKey !== 'string' || !sessionKey.includes(':') || sessionKey.length > 4096) {
      return
    }
    const parsed = persistedChatDockLayoutSchema.nullable().safeParse(data.layout)
    if (!parsed.success) {
      return
    }
    const local = useAppStore.getState().chatDockLayoutBySessionId[sessionKey]
    const layout = parsed.data ? restoreChatDockLayout(parsed.data) : null
    if (!hasExtensionTab(local) && !hasExtensionTab(layout ?? undefined)) {
      return
    }
    receiving = true
    try {
      if (layout) {
        appStoreActions.receiveChatDockLayout(sessionKey, layout)
      } else {
        appStoreActions.deleteChatDockLayout(sessionKey)
      }
    } finally {
      receiving = false
    }
  }
  return () => {
    unsubscribe()
    channel.close()
  }
}
