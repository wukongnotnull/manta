import { createContext, useCallback, useState } from 'react'
import { appStoreActions } from '@/store/actions'
import type { StructuredSessionTaskStop } from '../../tools/tasks/use-structured-session-task-stop'
import type { WorkerDockRowView } from '../../tools/tasks/dock/WorkerDockRow'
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
    structuredAttachments: true,
    runtimeContext,
    isVisible
  }
}

type TaskTranscript = Pick<
  NativeChatMessageListProps,
  | 'session'
  | 'journalItems'
  | 'journalSubmissions'
  | 'journalLatestTurn'
  | 'subagentRoster'
  | 'structuredAttachments'
  | 'runtimeContext'
  | 'isVisible'
> & { paneKey: string }

export type BackgroundTaskPanel = {
  transcript: TaskTranscript | null
  stop?: StructuredSessionTaskStop
}

type BackgroundTaskRequest =
  | { ownerKey: string; row: WorkerDockRowView }
  | { paneKey: string; agentId: string }

export const ReportTerminalTranscriptContext = createContext<
  ((transcript: TaskTranscript | null) => void) | null
>(null)

export const OpenBackgroundTaskContext = createContext<
  ((request: BackgroundTaskRequest) => void) | null
>(null)

export function useBackgroundTaskDock(
  sessionKey: string,
  taskPanel: BackgroundTaskPanel | null,
  terminal: boolean,
  hasTaskTab: boolean
) {
  const [request, setRequest] = useState<BackgroundTaskRequest | null>(null)
  const [terminalTranscript, setTerminalTranscript] = useState<TaskTranscript | null>(null)
  const clearRequest = useCallback(() => setRequest(null), [])
  const openTask = useCallback(
    (task: BackgroundTaskRequest) => {
      setRequest(task)
      appStoreActions.setChatDockExpandedZone(sessionKey, null)
      appStoreActions.openChatDockKind(sessionKey, 'background-tasks')
    },
    [sessionKey]
  )
  const panel = taskPanel ?? (terminalTranscript && { transcript: terminalTranscript })
  return {
    openTask: taskPanel || terminal ? openTask : null,
    reportTerminalTranscript: terminal && hasTaskTab ? setTerminalTranscript : null,
    panel: panel && { ...panel, request, clearRequest }
  }
}

export const BackgroundTaskPanelContext = createContext<
  | (BackgroundTaskPanel & {
      request: BackgroundTaskRequest | null
      clearRequest: () => void
    })
  | null
>(null)
