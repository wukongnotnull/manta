import { useMemo } from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { agentStateLabel } from '@/components/agent/status/AgentStateDot'
import {
  agentChildRowDetailText,
  agentChildRowName
} from '@/components/agent/status/agent-child-row-text'
import { WorkerDockGlyph } from '@/components/native-chat/tools/tasks/dock/WorkerDockGlyph'
import { workerDockKindLabel } from '@/components/native-chat/tools/tasks/dock/worker-dock-labels'
import type { AgentChildRowModel } from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import { backgroundTaskRowMeta } from '../../../../../../shared/agent-status/presentation/background-tasks/background-task-roster'
import {
  countRows,
  glyphFor,
  splitRows,
  stateClass,
  type SessionRows
} from './native-chat-side-panel-background-task-model'

function TaskRow({
  row,
  depth,
  now,
  hostClockOffsetMs,
  locale
}: {
  row: AgentChildRowModel
  depth: number
  now: number
  hostClockOffsetMs: number
  locale: string
}) {
  const t = useTranslate()
  const sessionNow = now - hostClockOffsetMs
  const name = agentChildRowName(row)
  const detail = agentChildRowDetailText(row, sessionNow)
  const meta = backgroundTaskRowMeta(row, sessionNow)
  const state = agentStateLabel(row.displayState, t)
  const kind = workerDockKindLabel(t, row.kind)
  const startedAt = row.firstObservedAt > 0 ? row.firstObservedAt + hostClockOffsetMs : null
  const settledAt = row.settledAt !== undefined ? row.settledAt + hostClockOffsetMs : null
  const times = [
    startedAt ? new Date(startedAt).toLocaleString(locale) : null,
    settledAt ? new Date(settledAt).toLocaleString(locale) : null
  ]
    .filter(Boolean)
    .join(' → ')
  return (
    <>
      <div
        data-side-panel-background-task=""
        data-task-state={row.displayState}
        className="flex min-w-0 items-start gap-2 py-1.5 pr-3"
        style={{ paddingLeft: 12 + depth * 14 }}
        title={times || undefined}
      >
        <span className="flex h-4 w-3 shrink-0 items-center justify-center">
          <WorkerDockGlyph glyph={glyphFor(row)} terminal={row.kind === 'command'} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-chat-foreground-strong',
                row.kind === 'command' ? 'font-mono text-2xs' : 'text-xs'
              )}
            >
              {name}
            </span>
            {meta ? (
              <span className="shrink-0 text-2xs tabular-nums text-chat-hint">{meta}</span>
            ) : null}
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-2xs leading-4 text-chat-hint">
            <span className="shrink-0">{kind}</span>
            <span aria-hidden="true">·</span>
            <span className={cn('shrink-0', stateClass(row))}>{state}</span>
            {detail ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="min-w-0 truncate">{detail}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
      {row.owned.map((owned, index) => (
        <TaskRow
          key={`${owned.id}:${index}`}
          row={owned}
          depth={depth + 1}
          now={now}
          hostClockOffsetMs={hostClockOffsetMs}
          locale={locale}
        />
      ))}
    </>
  )
}

function TaskSection({
  label,
  rows,
  now,
  hostClockOffsetMs,
  locale
}: {
  label: string
  rows: readonly AgentChildRowModel[]
  now: number
  hostClockOffsetMs: number
  locale: string
}) {
  if (rows.length === 0) {
    return null
  }
  return (
    <section className="py-1">
      <div className="flex items-center justify-between px-3 pb-1 pt-1.5">
        <h4 className="m-0 text-2xs font-medium uppercase tracking-wide text-chat-hint">{label}</h4>
        <span className="text-2xs tabular-nums text-chat-hint">{countRows(rows, () => true)}</span>
      </div>
      {rows.map((row, index) => (
        <TaskRow
          key={`${row.id}:${index}`}
          row={row}
          depth={0}
          now={now}
          hostClockOffsetMs={hostClockOffsetMs}
          locale={locale}
        />
      ))}
    </section>
  )
}

export function SessionGroup({
  session,
  now,
  locale
}: {
  session: SessionRows
  now: number
  locale: string
}) {
  const t = useTranslate()
  const { running, settled } = useMemo(() => splitRows(session.rows), [session.rows])
  return (
    <section className="border-b border-chat-composer-border/70 pb-1 last:border-b-0">
      <div className="flex min-w-0 items-baseline justify-between gap-2 px-3 pb-0.5 pt-2.5">
        <h3 className="m-0 min-w-0 truncate text-xs font-medium text-chat-foreground-strong">
          {session.title}
        </h3>
        {session.incomplete ? (
          <span className="shrink-0 text-2xs text-status-warning-text">
            {t(
              'components.native-chat.workerDock.unlistedDetail',
              'Some background work isn’t listed here'
            )}
          </span>
        ) : null}
      </div>
      <TaskSection
        label={t('components.native-chat.workerDock.running', 'Running')}
        rows={running}
        now={now}
        hostClockOffsetMs={session.hostClockOffsetMs}
        locale={locale}
      />
      <TaskSection
        label={t('components.native-chat.automationRun.finished', 'Finished')}
        rows={settled}
        now={now}
        hostClockOffsetMs={session.hostClockOffsetMs}
        locale={locale}
      />
    </section>
  )
}
