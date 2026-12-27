import { useMemo } from 'react'
import { ListChecks } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import { useWorktreeAgentRows } from '@/components/sidebar/workspace-card/activity/useWorktreeAgentRows'
import {
  structuredSessionChildRowContext,
  useStructuredSessionChildRowContext
} from '@/components/native-chat/tools/tasks/use-structured-session-child-row-context'
import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import {
  countRows,
  inventoryRows,
  workspaceEntryRows,
  type SessionRows
} from './native-chat-side-panel-background-task-model'
import { SessionGroup } from './NativeChatSidePanelBackgroundTaskRows'

export function NativeChatSidePanelBackgroundTasks({
  worktreeId,
  paneKey,
  inventory,
  visible
}: {
  worktreeId: string | null
  paneKey?: string | null
  inventory: AgentSessionBackgroundTaskState | null | undefined
  visible: boolean
}) {
  const t = useTranslate()
  const locale = useIntlLocale()
  const currentContext = useStructuredSessionChildRowContext(
    paneKey ?? '',
    visible && Boolean(paneKey) && inventory?.children !== undefined
  )
  const freshnessNow = useNow(30_000, visible)
  const workspaceRows = useWorktreeAgentRows(worktreeId ?? '', visible && Boolean(worktreeId))
  const currentRows = useMemo(
    () => (inventory ? inventoryRows(inventory, currentContext) : []),
    [currentContext, inventory]
  )
  const otherSessions = useMemo<SessionRows[]>(() => {
    const sessions: SessionRows[] = []
    const seen = new Set<string>()
    for (const row of workspaceRows) {
      if (
        row.rowSource !== 'live' ||
        (row.paneKey === paneKey && inventory != null) ||
        seen.has(row.paneKey)
      ) {
        continue
      }
      seen.add(row.paneKey)
      const rows = workspaceEntryRows(row, freshnessNow)
      if (rows.length === 0) {
        continue
      }
      const context = structuredSessionChildRowContext(row.entry, freshnessNow)
      sessions.push({
        id: row.paneKey,
        title: row.entry.terminalTitle || row.tab.title,
        rows,
        hostClockOffsetMs: context.hostClockOffsetMs
      })
    }
    return sessions
  }, [freshnessNow, inventory, paneKey, workspaceRows])
  const sessions = useMemo<SessionRows[]>(() => {
    const current =
      currentRows.length > 0
        ? [
            {
              id: paneKey ?? 'current',
              title: t('components.agentSessionContinuation.untitledSession', 'Current session'),
              rows: currentRows,
              hostClockOffsetMs: currentContext?.hostClockOffsetMs ?? 0,
              ...(inventory?.incomplete ? { incomplete: true } : {})
            }
          ]
        : []
    return [...current, ...otherSessions]
  }, [
    currentContext?.hostClockOffsetMs,
    currentRows,
    inventory?.incomplete,
    otherSessions,
    paneKey,
    t
  ])
  const runningCount = useMemo(
    () =>
      sessions.reduce(
        (total, session) => total + countRows(session.rows, (row) => !row.settled),
        0
      ),
    [sessions]
  )
  const settledCount = useMemo(
    () =>
      sessions.reduce((total, session) => total + countRows(session.rows, (row) => row.settled), 0),
    [sessions]
  )
  const now = useNow(1000, visible && runningCount > 0)

  if (sessions.length === 0) {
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
  const totalCount = runningCount + settledCount
  const totalSummary = t(
    'components.native-chat.backgroundTasks.headerTotal',
    '{{count}} background tasks',
    {
      count: totalCount,
      defaultValue_one: '{{count}} background task'
    }
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center justify-end gap-2 border-b border-chat-composer-border px-3 text-xs text-chat-hint">
        <span>{runningSummary}</span>
        <span aria-hidden="true">·</span>
        <span>{totalSummary}</span>
      </div>
      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto pb-2">
        {sessions.map((session) => (
          <SessionGroup key={session.id} session={session} now={now} locale={locale} />
        ))}
      </div>
    </div>
  )
}
