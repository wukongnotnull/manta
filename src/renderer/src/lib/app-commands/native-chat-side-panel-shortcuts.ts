import {
  setNativeChatSidePanelState,
  toggleNativeChatSidePanelKind,
  type NativeChatSidePanelKind
} from '@/components/native-chat/side-panel/native-chat-side-panel-state'
import type { KeybindingActionId } from '../../../../shared/keybindings/types'

type Claim = (actionId: KeybindingActionId, run: () => void) => boolean

// Chat pages hide the right sidebar and route its chords to their side panel;
// appending these entries overwrites the right-sidebar ones (later Map keys win).
export function createNativeChatSidePanelShortcuts(
  claim: Claim
): (readonly [KeybindingActionId, () => boolean])[] {
  const claimKind = (actionId: KeybindingActionId, kind: NativeChatSidePanelKind): boolean =>
    claim(actionId, () =>
      setNativeChatSidePanelState((s) => toggleNativeChatSidePanelKind(s, kind))
    )
  return [
    [
      'sidebar.right.toggle',
      () =>
        claim('sidebar.right.toggle', () =>
          setNativeChatSidePanelState((s) => ({ ...s, open: !s.open }))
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
