import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import { cn } from '@/lib/class-names'
import { NativeChatActivityPanel } from './NativeChatActivityPanel'
import { useNativeChatActivityOpen } from './native-chat-activity-open'
import { NativeChatSidePanelDock } from '../side-panel/NativeChatSidePanelFrame'
import { useNativeChatSidePanelState } from '../side-panel/native-chat-side-panel-state'

/** The controller fields the activity column reads, structurally typed against the session's controller. */
export type NativeChatActivityController = {
  messages: readonly NativeChatMessage[]
  journalItems: readonly AgentJournalRenderItem[] | undefined
  submissions: readonly AgentJournalSubmission[]
  latestTurn?: AgentSessionLatestTurn | null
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
      <NativeChatSidePanelDock worktreeId={worktreeId} />
    </div>
  )
}
