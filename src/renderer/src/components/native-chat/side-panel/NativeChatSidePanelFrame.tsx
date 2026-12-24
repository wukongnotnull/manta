import type { SetStateAction } from 'react'
import {
  closeNativeChatSidePanelTab,
  openNativeChatSidePanelKind,
  useNativeChatSidePanelState,
  type NativeChatSidePanelKind,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'
import { NativeChatSidePanel } from './NativeChatSidePanel'

export function NativeChatSidePanelController({
  state,
  setState
}: {
  state: NativeChatSidePanelState
  setState: (action: SetStateAction<NativeChatSidePanelState>) => void
}): React.JSX.Element {
  return (
    <NativeChatSidePanel
      state={state}
      onOpenKind={(kind: NativeChatSidePanelKind) =>
        setState((current) => openNativeChatSidePanelKind(current, kind))
      }
      onCloseTab={(tabId) => setState((current) => closeNativeChatSidePanelTab(current, tabId))}
      onHide={() => setState((current) => ({ ...current, open: false, expanded: false }))}
      onToggleExpanded={() => setState((current) => ({ ...current, expanded: !current.expanded }))}
    />
  )
}

/** The session-owned side panel column; null while hidden. */
export function NativeChatSidePanelDock(): React.JSX.Element | null {
  const [state, setState] = useNativeChatSidePanelState()
  if (!state.open) {
    return null
  }
  return <NativeChatSidePanelController state={state} setState={setState} />
}
