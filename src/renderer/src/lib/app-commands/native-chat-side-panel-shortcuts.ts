import type { NativeChatSidePanelKind } from '@/components/native-chat/side-panel/native-chat-side-panel-state'
import {
  DOCK_ZONE_IDS,
  EMPTY_CHAT_DOCK_LAYOUT
} from '@/components/native-chat/dock-zones/chat-dock-layout-state'
import { focusedChatDockSessionKey } from '@/components/native-chat/dock-zones/chat-dock-session-key'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import type { KeybindingActionId } from '../../../../shared/keybindings/types'

type Claim = (actionId: KeybindingActionId, run: () => void) => boolean

function dockKindActive(sessionKey: string, kind: NativeChatSidePanelKind): boolean {
  const layout =
    useAppStore.getState().chatDockLayoutBySessionId[sessionKey] ?? EMPTY_CHAT_DOCK_LAYOUT
  return DOCK_ZONE_IDS.some((zone) => {
    const state = layout.zones[zone]
    return (
      state?.activeTabId != null &&
      state.tabs.some((tab) => tab.id === state.activeTabId && tab.kind === kind)
    )
  })
}

function dockVisible(sessionKey: string): boolean {
  return (useAppStore.getState().chatDockLayoutBySessionId[sessionKey] ?? EMPTY_CHAT_DOCK_LAYOUT)
    .visible
}

function toggleDockKind(sessionKey: string, kind: NativeChatSidePanelKind): void {
  if (dockVisible(sessionKey) && dockKindActive(sessionKey, kind)) {
    appStoreActions.setChatDockVisible(sessionKey, false)
    return
  }
  appStoreActions.openChatDockKind(sessionKey, kind)
}

// Chat pages hide the right sidebar and route its chords to the chat's dock zones;
// appending these entries overwrites the right-sidebar ones (later Map keys win).
export function createNativeChatSidePanelShortcuts(
  claim: Claim
): (readonly [KeybindingActionId, () => boolean])[] {
  const withFocusedChat = (run: (sessionKey: string) => void): void => {
    const sessionKey = focusedChatDockSessionKey(useAppStore.getState())
    if (sessionKey) {
      run(sessionKey)
    }
  }
  const claimKind = (actionId: KeybindingActionId, kind: NativeChatSidePanelKind): boolean =>
    claim(actionId, () => withFocusedChat((sessionKey) => toggleDockKind(sessionKey, kind)))
  return [
    [
      'sidebar.right.toggle',
      () =>
        claim('sidebar.right.toggle', () =>
          withFocusedChat((sessionKey) =>
            appStoreActions.setChatDockVisible(sessionKey, !dockVisible(sessionKey))
          )
        )
    ],
    ['sidebar.explorer.toggle', () => claimKind('sidebar.explorer.toggle', 'files')],
    ['chat.sideChat.toggle', () => claimKind('chat.sideChat.toggle', 'side-chat')],
    [
      'sidebar.sourceControl.toggle',
      () =>
        // Why: the terminal's own find bar owns this chord while it is open.
        document.querySelector('[data-terminal-search-root]')
          ? false
          : claimKind('sidebar.sourceControl.toggle', 'changes')
    ]
  ]
}
