import { useMemo } from 'react'
import { CaretRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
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
  stateClass
} from './native-chat-side-panel-background-task-model'

type OpenTask = (row: AgentChildRowModel) => void

type TaskRowContext = {
  now: number
  hostClockOffsetMs: number
  dateTime: Intl.DateTimeFormat
  onOpen: OpenTask
}

export function taskTimes(
  row: AgentChildRowModel,
  hostClockOffsetMs: number,
  dateTime: Intl.DateTimeFormat
) {
  const startedAt = row.firstObservedAt > 0 ? row.firstObservedAt + hostClockOffsetMs : null
  const settledAt = row.settledAt !== undefined ? row.settledAt + hostClockOffsetMs : null
  const timestamp = startedAt ?? settledAt
  return startedAt && settledAt && settledAt > startedAt
    ? dateTime.formatRange(startedAt, settledAt)
    : timestamp
      ? dateTime.format(timestamp)
      : undefined
}

function TaskRow({
  row,
  depth,
  context
}: {
  row: AgentChildRowModel
  depth: number
  context: TaskRowContext
}) {
  const t = useTranslate()
  const { now, hostClockOffsetMs, dateTime, onOpen } = context
  const inset = 12 + depth * 14
  const name = agentChildRowName(row)
  const detail = agentChildRowDetailText(row, now)
  const meta = backgroundTaskRowMeta(row, now - hostClockOffsetMs)
  const state = agentStateLabel(row.displayState, t)
  const kind = workerDockKindLabel(t, row.kind)
  return (
    <>
      <Button
        type="button"
        variant="picker-item"
        size="picker-item"
        data-side-panel-background-task={row.id}
        data-task-state={row.displayState}
        className="flex items-start pr-3"
        style={{ paddingLeft: inset }}
        title={taskTimes(row, hostClockOffsetMs, dateTime)}
        onClick={() => onOpen(row)}
      >
        <span className="flex h-4 w-3 shrink-0 items-center justify-center">
          <WorkerDockGlyph glyph={glyphFor(row)} terminal={row.kind === 'command'} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2">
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
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-2xs leading-4 text-chat-hint">
            <span className="shrink-0">{kind}</span>
            <span aria-hidden="true">·</span>
            <span className={cn('shrink-0', stateClass(row))}>{state}</span>
            {detail ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="min-w-0 truncate">{detail}</span>
              </>
            ) : null}
          </span>
        </span>
        <CaretRight aria-hidden className="size-3 self-center text-chat-hint" />
      </Button>
      {row.owned.map((owned) => (
        <TaskRow key={owned.id} row={owned} depth={depth + 1} context={context} />
      ))}
    </>
  )
}

function TaskSection({
  label,
  rows,
  context
}: {
  label: string
  rows: readonly AgentChildRowModel[]
  context: TaskRowContext
}) {
  if (rows.length === 0) {
    return null
  }
  return (
    <section className="py-1">
      <div className="flex items-center justify-between px-3 pb-1 pt-1.5">
        <h3 className="m-0 text-2xs font-medium uppercase tracking-wide text-chat-hint">{label}</h3>
        <span className="text-2xs tabular-nums text-chat-hint">{countRows(rows)}</span>
      </div>
      {rows.map((row) => (
        <TaskRow key={row.id} row={row} depth={0} context={context} />
      ))}
    </section>
  )
}

export function BackgroundTaskRows({
  rows,
  hostClockOffsetMs,
  now,
  locale,
  onOpen
}: {
  rows: readonly AgentChildRowModel[]
  hostClockOffsetMs: number
  now: number
  locale: string
  onOpen: OpenTask
}) {
  const t = useTranslate()
  const { running, settled } = useMemo(() => splitRows(rows), [rows])
  const dateTime = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' }),
    [locale]
  )
  const context = { now, hostClockOffsetMs, dateTime, onOpen }
  return (
    <>
      <TaskSection
        label={t('components.native-chat.workerDock.running', 'Running')}
        rows={running}
        context={context}
      />
      <TaskSection
        label={t('components.native-chat.automationRun.finished', 'Finished')}
        rows={settled}
        context={context}
      />
    </>
  )
}
