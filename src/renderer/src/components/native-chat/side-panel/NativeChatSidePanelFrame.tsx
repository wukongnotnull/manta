import { useEffect, useState } from 'react'
import { useNativeChatSidePanelState } from './native-chat-side-panel-state'
import { NativeChatSidePanel } from './NativeChatSidePanel'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'

/** The window's side panel beside a session or draft; after first use it hides in the DOM so embedded guests survive. */
export function NativeChatSidePanelDock({
  worktreeId,
  paneKey,
  backgroundTaskInventory
}: {
  worktreeId: string | null
  paneKey?: string | null
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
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
      <NativeChatSidePanel
        state={state}
        setState={setState}
        worktreeId={worktreeId}
        paneKey={paneKey}
        backgroundTaskInventory={backgroundTaskInventory}
      />
    </div>
  )
}
