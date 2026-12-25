import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { useContext, useMemo } from 'react'
import { cn } from '@/lib/class-names'
import { NativeChatActivityPanel } from './NativeChatActivityPanel'
import { useNativeChatActivityOpen } from './native-chat-activity-open'
import { NativeChatSidePanelDock } from '../side-panel/NativeChatSidePanelFrame'
import { useNativeChatSidePanelState } from '../side-panel/native-chat-side-panel-state'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import {
  NativeChatEmbeddedSideChatContext,
  NativeChatSideChatSourceContext,
  useNativeChatSideChatSourceForTab
} from '../side-panel/side-chat/native-chat-side-chat-source'

/** The controller fields the activity column reads, structurally typed against the session's controller. */
export type NativeChatActivityController = {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  submissions: readonly AgentJournalSubmission[]
  latestTurn?: AgentSessionLatestTurn | null
  paneKey?: string
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
}

/** Splits the chat surface into the conversation column and the toggleable activity column. */
export function NativeChatActivityFrame({
  controller,
  worktreeId,
  children
}: {
  controller: NativeChatActivityController
  worktreeId: string | null
  children: React.ReactNode
}): React.JSX.Element {
  const [open] = useNativeChatActivityOpen()
  const [sidePanelState] = useNativeChatSidePanelState()
  // A side chat drawn in the side panel must not draw that panel again inside itself.
  const embedded = useContext(NativeChatEmbeddedSideChatContext)
  const reported = useNativeChatSideChatSourceForTab(
    useContext(NativeChatViewTabContext)?.tabId ?? null
  )
  const source = useMemo(
    () => (reported ? { ...reported, worktreeId } : null),
    [reported, worktreeId]
  )
  if (embedded) {
    return <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
  }
  const sidePanelExpanded = sidePanelState.open && sidePanelState.expanded
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-row">
      <div
        className={
          sidePanelExpanded
            ? 'hidden'
            : cn('relative flex min-h-0 min-w-0 flex-1 flex-row', sidePanelState.open && 'min-w-80')
        }
      >
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
        {open ? (
          <NativeChatActivityPanel
            messages={controller.messages}
            journalItems={controller.journalItems}
            journalSubmissions={controller.submissions}
            latestTurn={controller.latestTurn}
            worktreeId={worktreeId}
          />
        ) : null}
      </div>
      <NativeChatSideChatSourceContext value={source}>
        <NativeChatSidePanelDock
          worktreeId={worktreeId}
          paneKey={controller.paneKey}
          backgroundTaskInventory={controller.backgroundTaskInventory}
        />
      </NativeChatSideChatSourceContext>
    </div>
  )
}
