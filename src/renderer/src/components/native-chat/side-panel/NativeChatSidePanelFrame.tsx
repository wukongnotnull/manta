import { useNativeChatSidePanelState } from './native-chat-side-panel-state'
import { NativeChatSidePanel } from './NativeChatSidePanel'

/** The window's side panel beside a session or draft; null while hidden. */
export function NativeChatSidePanelDock({
  worktreeId
}: {
  worktreeId: string | null
}): React.JSX.Element | null {
  const [state, setState] = useNativeChatSidePanelState()
  if (!state.open) {
    return null
  }
  return <NativeChatSidePanel state={state} setState={setState} worktreeId={worktreeId} />
}
