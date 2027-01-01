import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { ChatDockToggleButton } from '../../native-chat/dock-zones/ChatDockToggleButton'
import { isDockOnScreen } from '../../native-chat/dock-zones/chat-dock-layout-state'
import { useTerminalSessionDock } from './terminal-session-dock-context'

/** Session-level dock panel toggle for terminal panes, mirroring the chat pane header's. */
export function TerminalPaneSidePanelToggle(): React.JSX.Element | null {
  const sessionDock = useTerminalSessionDock()
  const sessionKey = sessionDock?.sessionKey ?? null
  const layout = useAppStoreEntry('chatDockLayoutBySessionId', sessionKey)
  if (!sessionKey || isDockOnScreen(layout)) {
    return null
  }
  return (
    <ChatDockToggleButton
      placement="terminal"
      onClick={(event) => {
        event.stopPropagation()
        appStoreActions.setChatDockVisible(sessionKey, true)
      }}
    />
  )
}
