import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { NativeChatActivityPanel } from './NativeChatActivityPanel'
import { useNativeChatActivityOpen } from './native-chat-activity-open'
import {
  BackgroundTaskTranscriptContext,
  type BackgroundTaskTranscript
} from '../side-panel/background-tasks/native-chat-background-task-transcript'
import { ChatDockSurface } from '../dock-zones/ChatDockSurface'
import { useReserveCollapsedSidebarHeaderSpace } from '../pane/actions/use-reserve-collapsed-sidebar-header-space'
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

const ACTIVITY_PANEL_FLOATING_WIDTH = 760

/** Splits the chat surface into the conversation column and the toggleable activity column. */
export function NativeChatActivityFrame({
  controller,
  worktreeId,
  taskTranscript = null,
  children
}: {
  controller: NativeChatActivityController
  worktreeId: string | null
  taskTranscript?: BackgroundTaskTranscript | null
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useNativeChatActivityOpen()
  const frameRef = useRef<HTMLDivElement | null>(null)
  const [frameWidth, setFrameWidth] = useState(Number.POSITIVE_INFINITY)
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame || typeof ResizeObserver === 'undefined') {
      return
    }
    setFrameWidth(frame.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setFrameWidth(entry.contentRect.width)
      }
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])
  const dismissActivity = useCallback(() => setOpen(false), [setOpen])
  // A side chat drawn in the side panel must not draw that panel again inside itself.
  const embedded = useContext(NativeChatEmbeddedSideChatContext)
  const viewTab = useContext(NativeChatViewTabContext)
  const reserveCollapsedSidebarHeaderSpace = useReserveCollapsedSidebarHeaderSpace(worktreeId, {
    tabId: viewTab?.tabId
  })
  const reported = useNativeChatSideChatSourceForTab(viewTab?.tabId ?? null)
  const source = useMemo(
    () => (reported ? { ...reported, worktreeId } : null),
    [reported, worktreeId]
  )
  const floating = frameWidth < ACTIVITY_PANEL_FLOATING_WIDTH
  useLayoutEffect(() => {
    // Half the docked panel width: recenters floating chrome (bot banner) over the conversation column.
    frameRef.current?.style.setProperty(
      '--activity-center-shift',
      open && !floating ? '160px' : '0px'
    )
  }, [open, floating])
  if (embedded) {
    return <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
  }
  const center = (
    <div ref={frameRef} className="relative flex min-h-0 min-w-0 flex-1 flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      {open ? (
        <NativeChatActivityPanel
          messages={controller.messages}
          journalItems={controller.journalItems}
          journalSubmissions={controller.submissions}
          latestTurn={controller.latestTurn}
          worktreeId={worktreeId}
          floating={floating}
          onDismiss={dismissActivity}
        />
      ) : null}
    </div>
  )
  if (!viewTab?.conversation) {
    return center
  }
  return (
    <NativeChatSideChatSourceContext value={source}>
      <BackgroundTaskTranscriptContext value={taskTranscript}>
        <ChatDockSurface
          sessionKey={viewTab.conversation}
          worktreeId={worktreeId}
          paneKey={controller.paneKey}
          backgroundTaskInventory={controller.backgroundTaskInventory}
          reserveCollapsedSidebarHeaderSpace={reserveCollapsedSidebarHeaderSpace}
        >
          {center}
        </ChatDockSurface>
      </BackgroundTaskTranscriptContext>
    </NativeChatSideChatSourceContext>
  )
}
