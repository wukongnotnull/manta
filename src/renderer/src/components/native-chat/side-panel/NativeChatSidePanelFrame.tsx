import {
  closeNativeChatSidePanelTab,
  openNativeChatSidePanelKind,
  useNativeChatSidePanelState,
  type NativeChatSidePanelKind
} from './native-chat-side-panel-state'
import { NativeChatSidePanel } from './NativeChatSidePanel'

/** The session-owned side panel column; null while hidden. */
export function NativeChatSidePanelDock(): React.JSX.Element | null {
  const [state, setState] = useNativeChatSidePanelState()
  const openKind = (kind: NativeChatSidePanelKind): void => {
    setState((current) => openNativeChatSidePanelKind(current, kind))
  }
  if (!state.open) {
    return null
  }
  return (
    <NativeChatSidePanel
      state={state}
      onOpenKind={openKind}
      onCloseTab={(tabId) => setState((current) => closeNativeChatSidePanelTab(current, tabId))}
      onHide={() => setState((current) => ({ ...current, open: false }))}
    />
  )
}
