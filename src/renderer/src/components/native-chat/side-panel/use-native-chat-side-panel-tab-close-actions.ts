import { useCallback, useMemo, type SetStateAction } from 'react'
import {
  closeAllNativeChatSidePanelTabs,
  closeNativeChatSidePanelTab,
  closeOtherNativeChatSidePanelTabs,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'
import { closeNativeChatSidePanelTerminals } from './terminal/native-chat-side-panel-terminal'

export function useNativeChatSidePanelTabCloseActions(
  state: NativeChatSidePanelState,
  setState: (action: SetStateAction<NativeChatSidePanelState>) => void
): {
  closeTab: (tabId: string) => void
  closeOtherTabs: (tabId: string) => void
  closeAllTabs: () => void
} {
  const hasTerminalTab = state.tabs.some((tab) => tab.kind === 'terminal')
  const closePanelTab = useCallback(
    (tabId: string) => {
      const apply = (current: NativeChatSidePanelState) =>
        closeNativeChatSidePanelTab(current, tabId)
      if (state.tabs.find((tab) => tab.id === tabId)?.kind === 'terminal') {
        closeNativeChatSidePanelTerminals({
          onAllClosed: () => setState(apply)
        })
        return
      }
      setState(apply)
    },
    [setState, state.tabs]
  )
  const closeOtherPanelTabs = useCallback(
    (tabId: string) => {
      const apply = (current: NativeChatSidePanelState) =>
        closeOtherNativeChatSidePanelTabs(current, tabId)
      if (state.tabs.some((tab) => tab.kind === 'terminal' && tab.id !== tabId)) {
        closeNativeChatSidePanelTerminals({
          onAllClosed: () => setState(apply)
        })
        return
      }
      setState(apply)
    },
    [setState, state.tabs]
  )
  const closeAllPanelTabs = useCallback(() => {
    const apply = (current: NativeChatSidePanelState) => closeAllNativeChatSidePanelTabs(current)
    if (hasTerminalTab) {
      closeNativeChatSidePanelTerminals({
        onAllClosed: () => setState(apply)
      })
      return
    }
    setState(apply)
  }, [hasTerminalTab, setState])
  return useMemo(
    () => ({
      closeTab: closePanelTab,
      closeOtherTabs: closeOtherPanelTabs,
      closeAllTabs: closeAllPanelTabs
    }),
    [closeAllPanelTabs, closeOtherPanelTabs, closePanelTab]
  )
}
