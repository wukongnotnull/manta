import { SidePanelEmptyState } from '../SidePanelEmptyState'
import { useContext, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ListChecks } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import { projectionBesideStreamedText } from '../../../../../../shared/agent-session/view/structured-agent-session-streamed-text-rows'
import { useNativeChatVisualOwner } from '../../media/visuals/native-chat-visual-owner'
import { structuredReadOwnerKey } from '../../session/structured/read/structured-agent-session-read-owner-registry'
import {
  flattenAgentChildRowModels,
  type AgentChildRowModel
} from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/chat-pane-address'
import { useStructuredSessionChildRowContext } from '@/components/native-chat/tools/tasks/use-structured-session-child-row-context'
import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import {
  inventoryRows,
  retainedTaskFailure,
  transcriptAgentRow
} from './native-chat-side-panel-background-task-model'
import { BackgroundTaskRows } from './NativeChatSidePanelBackgroundTaskRows'
import { NativeChatSidePanelBackgroundTaskDetail } from './NativeChatSidePanelBackgroundTaskDetail'
import { workerDockProviderRowId } from '../../tools/tasks/dock/worker-dock-provider-row'
import { BackgroundTaskPanelContext } from './native-chat-background-task-transcript'

type Selection =
  | { rowId: string; key: string; failure?: AgentChildRowModel }
  | { agentId: string; key: string }

export function NativeChatSidePanelBackgroundTasks({
  paneKey,
  inventory,
  visible
}: {
  paneKey?: string | null
  inventory: AgentSessionBackgroundTaskState | null | undefined
  visible: boolean
}) {
  const t = useTranslate()
  const locale = useIntlLocale()
  const owner = useNativeChatVisualOwner()
  const source = owner && chatPaneKey(owner.sessionId) === paneKey ? owner : null
  const ownerKey = source && structuredReadOwnerKey(source.sessionId, source.target)
  const panel = useContext(BackgroundTaskPanelContext)
  const request = panel?.request
  const transcript =
    panel?.transcript && panel.transcript.paneKey === paneKey ? panel.transcript : null
  const [selection, setSelection] = useState<Selection | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const returnTo = useRef<Selection | null>(null)
  const currentContext = useStructuredSessionChildRowContext(
    paneKey ?? '',
    visible && Boolean(paneKey) && inventory?.children !== undefined
  )
  const hostClockOffsetMs = currentContext?.hostClockOffsetMs ?? 0
  const rows = useMemo(
    () => (inventory ? inventoryRows(inventory, currentContext) : []),
    [currentContext, inventory]
  )
  const allRows = useMemo(() => flattenAgentChildRowModels(rows), [rows])
  const runningCount = useMemo(() => allRows.filter((row) => !row.settled).length, [allRows])
  const session = transcript?.session
  function historyKey(agentId: string) {
    return JSON.stringify([
      paneKey,
      ownerKey,
      session?.sessionId,
      session?.conversationKey,
      session?.transcriptIdentity,
      agentId
    ])
  }

  function task(row: AgentChildRowModel) {
    const view = inventory?.children?.find((child) => child.id === row.id)
    const key = JSON.stringify([
      source?.worktreeId,
      paneKey,
      ownerKey,
      row.id,
      row.kind,
      row.providerId,
      view?.invocation.invocationId,
      view?.invocation.generation
    ])
    return { key, row, view }
  }
  function open(row: AgentChildRowModel) {
    setSelection({ rowId: row.id, key: task(row).key })
  }
  function openAgent(agentId: string) {
    const agent = allRows.find((item) => item.kind === 'agent' && item.providerId === agentId)
    if (agent) {
      open(agent)
    } else if (transcript) {
      setSelection({ agentId, key: historyKey(agentId) })
    }
  }
  const applyRequest = useEffectEvent(() => {
    if (!request || !panel) {
      return
    }
    panel.clearRequest()
    if ('agentId' in request) {
      if (request.paneKey === paneKey) {
        openAgent(request.agentId)
      }
      return
    }
    const failure = retainedTaskFailure(request.row)
    const row = failure ?? allRows.find((item) => item.id === request.row.dispatchId)
    const target = row && task(row)
    if (
      source &&
      ownerKey === request.ownerKey &&
      target &&
      (failure ||
        (target.row.providerId === request.row.providerId &&
          workerDockProviderRowId(source.sessionId, target.row, target.view) === request.row.id))
    ) {
      setSelection({ rowId: target.row.id, key: target.key, failure })
    } else {
      setSelection(null)
    }
  })
  useLayoutEffect(() => {
    if (request) {
      applyRequest()
    }
  }, [request])

  const held = selection && 'rowId' in selection ? selection : null
  const row = held && (held.failure ?? allRows.find((item) => item.id === held.rowId))
  const historyId = selection && 'agentId' in selection ? selection.agentId : null
  const messages = historyId && session ? projectionBesideStreamedText(session.messages) : null
  const entry = historyId ? transcript?.subagentRoster?.get(historyId)?.entry : undefined
  const history = useMemo(
    () =>
      historyId && messages
        ? transcriptAgentRow(
            historyId,
            messages,
            entry,
            t('components.native-chat.subagents.unnamed', 'Subagent')
          )
        : null,
    [entry, historyId, messages, t]
  )
  const selected =
    history && historyId
      ? { key: historyKey(historyId), row: history, view: undefined }
      : row
        ? task(row)
        : null
  const now = useNow(1000, visible && (runningCount > 0 || history?.displayState === 'working'))
  // Never retarget an open command to a different invocation or host.
  if (!request && selection && selected?.key !== selection.key) {
    setSelection(null)
  }
  const back = () => {
    returnTo.current = selection
    setSelection(null)
  }
  useLayoutEffect(() => {
    const previous = returnTo.current
    if (selection || !previous) {
      return
    }
    returnTo.current = null
    if ('agentId' in previous) {
      list.current?.querySelector<HTMLElement>('[data-side-panel-background-task]')?.focus()
      return
    }
    list.current
      ?.querySelector<HTMLElement>(
        `[data-side-panel-background-task="${CSS.escape(previous.rowId)}"]`
      )
      ?.focus({ preventScroll: true })
  }, [selection])

  if (!selected && rows.length === 0 && !inventory?.incomplete) {
    return (
      <SidePanelEmptyState
        icon={ListChecks}
        title={t('components.native-chat.taskList.empty', 'No tasks')}
      />
    )
  }

  const runningSummary = t('components.native-chat.workerDock.runningCount', '{{count}} running', {
    count: runningCount
  })
  const totalSummary = t(
    'components.native-chat.backgroundTasks.headerTotal',
    '{{count}} background tasks',
    {
      count: allRows.length,
      defaultValue_one: '{{count}} background task'
    }
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {visible && selected && selected.key === selection?.key ? (
        <NativeChatSidePanelBackgroundTaskDetail
          key={selected.key}
          row={selected.row}
          view={selected.view}
          paneKey={paneKey}
          hostClockOffsetMs={hostClockOffsetMs}
          supportsTaskStop={inventory?.supportsTaskStop === true}
          source={source}
          now={now}
          onBack={back}
          onOpenAgent={(agentId) => (agentId === null ? back() : openAgent(agentId))}
        />
      ) : null}
      <div
        hidden={Boolean(selected)}
        className="flex h-10 shrink-0 items-center justify-end gap-2 border-b border-chat-composer-border px-3 text-xs text-chat-hint"
      >
        <span>{runningSummary}</span>
        <span aria-hidden="true">·</span>
        <span>{totalSummary}</span>
      </div>
      <div
        ref={list}
        hidden={Boolean(selected)}
        className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto pb-2"
      >
        {inventory?.incomplete ? (
          <p className="px-3 pt-2 text-2xs text-status-warning-text">
            {t(
              'components.native-chat.workerDock.unlistedDetail',
              'Some background work isn’t listed here'
            )}
          </p>
        ) : null}
        <BackgroundTaskRows
          rows={rows}
          hostClockOffsetMs={hostClockOffsetMs}
          now={now}
          locale={locale}
          onOpen={open}
        />
      </div>
    </div>
  )
}
