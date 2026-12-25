import { useEffect, useState } from 'react'
import { useNativeChatSidePanelState } from './native-chat-side-panel-state'
import { NativeChatSidePanel } from './NativeChatSidePanel'

/** The window's side panel beside a session or draft; after first use it hides in the DOM so embedded guests survive. */
export function NativeChatSidePanelDock({
  worktreeId
}: {
  worktreeId: string | null
}): React.JSX.Element | null {
  const [state, setState] = useNativeChatSidePanelState()
  const [opened, setOpened] = useState(state.open)
  useEffect(() => {
    if (state.open) {
      setOpened(true)
    }
  }, [state.open])
  if (!opened && !state.open) {
    return null
  }
  return (
    <div style={{ display: state.open ? 'contents' : 'none' }}>
      <NativeChatSidePanel state={state} setState={setState} worktreeId={worktreeId} />
    </div>
  )
}
