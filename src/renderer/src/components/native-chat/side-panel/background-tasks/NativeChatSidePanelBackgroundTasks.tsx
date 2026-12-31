import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ListChecks } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import { useNativeChatVisualOwner } from '../../media/visuals/native-chat-visual-owner'
import { structuredReadOwnerKey } from '../../session/structured/read/structured-agent-session-read-owner-registry'
import {
  flattenAgentChildRowModels,
  type AgentChildRowModel
} from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/chat-pane-address'
import { useStructuredSessionChildRowContext } from '@/components/native-chat/tools/tasks/use-structured-session-child-row-context'
import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { inventoryRows, retainedTaskFailure } from './native-chat-side-panel-background-task-model'
import { BackgroundTaskRows } from './NativeChatSidePanelBackgroundTaskRows'
import { NativeChatSidePanelBackgroundTaskDetail } from './NativeChatSidePanelBackgroundTaskDetail'
import { workerDockProviderRowId } from '../../tools/tasks/dock/worker-dock-provider-row'
import { BackgroundTaskPanelContext } from './native-chat-background-task-transcript'

type Selection = { rowId: string; key: string; failure?: AgentChildRowModel }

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
  const now = useNow(1000, visible && runningCount > 0)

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
  const rowId = request?.row.dispatchId ?? selection?.rowId
  const failure = request ? retainedTaskFailure(request.row) : selection?.failure
  const row = failure ?? (rowId && allRows.find((entry) => entry.id === rowId))
  const selected = row ? task(row) : null
  // Never retarget an open command to a different invocation or host.
  if (!request && selection && selected?.key !== selection.key) {
    setSelection(null)
  }
  useLayoutEffect(() => {
    if (!request || !panel) {
      return
    }
    if (
      source &&
      ownerKey === request.ownerKey &&
      selected &&
      (failure ||
        (selected.row.providerId === request.row.providerId &&
          workerDockProviderRowId(source.sessionId, selected.row, selected.view) ===
            request.row.id))
    ) {
      setSelection({ rowId: selected.row.id, key: selected.key, failure })
    } else {
      setSelection(null)
    }
    panel.clearRequest()
  }, [failure, ownerKey, panel, request, selected, source])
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
    list.current
      ?.querySelector<HTMLElement>(
        `[data-side-panel-background-task="${CSS.escape(previous.rowId)}"]`
      )
      ?.focus({ preventScroll: true })
  }, [selection])

  if (!selected && rows.length === 0 && !inventory?.incomplete) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
        <ListChecks className="mb-1.5 size-5 text-chat-hint" />
        <div className="text-sm font-medium text-chat-foreground-strong">
          {t('components.native-chat.taskList.empty', 'No tasks')}
        </div>
      </div>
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
          onOpenAgent={(agentId) => {
            if (agentId === null) {
              back()
              return
            }
            const agent = allRows.find(
              (item) => item.kind === 'agent' && item.providerId === agentId
            )
            if (agent) {
              open(agent)
            }
          }}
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
