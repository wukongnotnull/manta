import { createContext } from 'react'
import type { StructuredSessionTaskStop } from '../../tools/tasks/use-structured-session-task-stop'
import type { NativeChatMessageListProps } from '../../native-chat-message-list-props'
import type { useNativeChatStructuredSessionController } from '../../use-native-chat-structured-session-controller'

/** The conversation and its task panel read the same live journal, with independent scroll and selection. */
export function chatTranscriptProps(
  controller: ReturnType<typeof useNativeChatStructuredSessionController>['controller'],
  session: NativeChatMessageListProps['session'],
  isVisible: boolean,
  runtimeContext: NativeChatMessageListProps['runtimeContext']
) {
  return {
    paneKey: controller.paneKey,
    session,
    journalItems: controller.journalItems,
    journalSubmissions: controller.submissions,
    journalLatestTurn: controller.latestTurn,
    subagentRoster: controller.subagentRoster,
    runtimeContext,
    isVisible
  }
}

export type BackgroundTaskPanel = {
  transcript: ReturnType<typeof chatTranscriptProps> | null
  stop: StructuredSessionTaskStop
}

export const BackgroundTaskPanelContext = createContext<BackgroundTaskPanel | null>(null)
