import type { AppState } from '@/store/types'
import { extensionTabZone } from '../../native-chat/dock-zones/extension-tab-actions'

export function extensionTabNotShown(
  state: Pick<AppState, 'activeView' | 'chatDockLayoutBySessionId'>,
  sessionKey: string,
  tabKey: string
): string | null {
  const layout = state.chatDockLayoutBySessionId[sessionKey]
  const zone = extensionTabZone(layout, tabKey)
  if (
    !layout?.visible ||
    !zone ||
    layout.zones[zone]?.activeTabId !== tabKey ||
    (layout.expandedZone && layout.expandedZone !== zone)
  ) {
    return 'The extension tab is hidden.'
  }
  if (!visibleExtensionSession(sessionKey)) {
    return 'The session is hidden.'
  }
  return null
}

export function visibleExtensionSession(sessionKey: string): boolean {
  const element = document.querySelector(`[data-chat-dock-session="${CSS.escape(sessionKey)}"]`)
  return Boolean(
    element?.getClientRects().length &&
    !element.closest('[hidden],[inert]') &&
    element.checkVisibility({ visibilityProperty: true })
  )
}
