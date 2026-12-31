import { useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { CaretLeft } from '@phosphor-icons/react'
import { agentStateLabel } from '@/components/agent/status/AgentStateDot'
import {
  agentChildRowDetailText,
  agentChildRowName
} from '@/components/agent/status/agent-child-row-text'
import { Button } from '@/components/ui/button'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { isEditableTarget } from '@/lib/text-input/focus/editable-target'
import type { AgentChildWorkView } from '../../../../../../shared/agent-status/child-work/agent-status-child-work-view'
import type { AgentChildRowModel } from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import {
  backgroundTaskRowMeta,
  backgroundTaskRowStopId
} from '../../../../../../shared/agent-status/presentation/background-tasks/background-task-roster'
import type { NativeChatVisualOwner } from '../../media/visuals/native-chat-visual-owner'
import { NativeChatMessageList } from '../../NativeChatMessageList'
import { NativeChatInSubagentSheet } from '../../subagents/native-chat-subagent-sheet-context'
import { workerDockKindLabel } from '../../tools/tasks/dock/worker-dock-labels'
import { workerDockProviderRow } from '../../tools/tasks/dock/worker-dock-provider-row'
import { WorkerDockProviderOutput } from '../../tools/tasks/dock/WorkerDockProviderOutput'
import { sayBackgroundTaskTranslated as sayTask } from '../../tools/tasks/background-task-words-text'
import { BackgroundTaskPanelContext } from './native-chat-background-task-transcript'
import { stateClass } from './native-chat-side-panel-background-task-model'
import { taskTimes } from './NativeChatSidePanelBackgroundTaskRows'

export function NativeChatSidePanelBackgroundTaskDetail({
  row,
  view,
  paneKey,
  hostClockOffsetMs,
  supportsTaskStop,
  source,
  now,
  onBack,
  onOpenAgent
}: {
  row: AgentChildRowModel
  view?: AgentChildWorkView
  paneKey?: string | null
  hostClockOffsetMs: number
  supportsTaskStop: boolean
  source: NativeChatVisualOwner | null
  now: number
  onBack: () => void
  onOpenAgent: (agentId: string | null) => void
}) {
  const t = useTranslate()
  const locale = useIntlLocale()
  const panel = useContext(BackgroundTaskPanelContext)
  const back = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true })
  }, [panel?.request])
  const transcript = panel?.transcript
  const stop = panel?.stop
  const stopId = backgroundTaskRowStopId(row, supportsTaskStop)
  const stopping = stop?.stoppingAll || (stopId !== null && stop?.stoppingTaskIds.has(stopId))
  const agentId =
    row.kind === 'agent' && transcript && transcript.paneKey === paneKey
      ? row.providerId
      : undefined
  const output =
    row.kind !== 'agent' && (row.providerId || (row.kind === 'command' && view)) && source
      ? workerDockProviderRow(t, row, view, source.sessionId, false)
      : null
  const name = agentChildRowName(row)
  const kind = workerDockKindLabel(t, row.kind)
  const detail = agentChildRowDetailText(row, now)
  const emptyDetail =
    row.detail?.kind === 'operation' || row.detail?.kind === 'message' ? detail : undefined
  const meta = backgroundTaskRowMeta(row, now - hostClockOffsetMs)
  const dateTime = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' }),
    [locale]
  )
  const times = taskTimes(row, hostClockOffsetMs, dateTime)
  const backLabel = t('components.native-chat.question.back', 'Back')
  return (
    <section
      data-background-task-detail=""
      aria-label={name}
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          !event.defaultPrevented &&
          !isImeOwnedKeyboardEvent(event) &&
          !isEditableTarget(event.target) &&
          event.target instanceof Node &&
          event.currentTarget.contains(event.target)
        ) {
          event.preventDefault()
          event.stopPropagation()
          onBack()
        }
      }}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-chat-composer-border py-2 pl-2 pr-3">
        <Button
          ref={back}
          type="button"
          data-task-back=""
          variant="ghost-muted-inset"
          size="icon-sm"
          title={backLabel}
          aria-label={backLabel}
          onClick={onBack}
        >
          <CaretLeft aria-hidden className="size-3.5" />
        </Button>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 truncate text-xs font-medium text-chat-foreground-strong" title={name}>
            {agentId ? name : kind}
          </h3>
          <div
            className="mt-0.5 flex min-w-0 items-center gap-1 overflow-hidden text-2xs text-chat-hint"
            title={times}
          >
            <span className={`shrink-0 ${stateClass(row)}`}>
              {agentStateLabel(row.displayState, t)}
            </span>
            {meta ? <span className="truncate tabular-nums">· {meta}</span> : null}
            {row.model ? (
              <span className="truncate" title={row.model}>
                · {row.model}
              </span>
            ) : null}
          </div>
        </div>
        {stop && stopId && stopId.trim() ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={stopping}
            aria-label={stopping ? undefined : sayTask('stopTask', { value0: name })}
            onClick={(event) => {
              if (event.currentTarget === document.activeElement) {
                back.current?.focus({ preventScroll: true })
              }
              stop.onStop(stopId)
            }}
          >
            {stopping ? t('components.native-chat.status.stopping', 'Stopping…') : sayTask('stop')}
          </Button>
        ) : null}
      </div>
      {agentId && transcript ? (
        <NativeChatInSubagentSheet value>
          <NativeChatMessageList
            {...transcript}
            subagentView={{ agentId, open: onOpenAgent, emptyDetail }}
            structuredAttachments
            isWorking={false}
            expandSignal={false}
          />
        </NativeChatInSubagentSheet>
      ) : (
        <div className="scrollbar-sleek min-h-0 flex-1 select-text space-y-3 overflow-y-auto p-3 text-xs leading-relaxed wrap-anywhere text-chat-foreground">
          {output && source ? (
            <>
              {row.kind !== 'command' ? (
                <p className="whitespace-pre-wrap">{output.title}</p>
              ) : null}
              <WorkerDockProviderOutput
                row={output}
                sessionId={source.sessionId}
                target={source.target}
              />
            </>
          ) : (
            <>
              <p className="whitespace-pre-wrap font-medium">{name}</p>
              {detail ? <p className="whitespace-pre-wrap">{detail}</p> : null}
            </>
          )}
          <p className="text-2xs text-chat-hint">{times || row.providerId || row.id}</p>
        </div>
      )}
    </section>
  )
}
