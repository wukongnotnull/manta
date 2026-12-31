import type { Translate } from '@/i18n/use-translate'
import { agentChildRowName } from '@/components/agent/status/agent-child-row-text'
import { commandDetailTupleOf } from '../../../../../../../shared/agent-session/background-tasks/agent-session-command-details'
import type { AgentChildWorkView } from '../../../../../../../shared/agent-status/child-work/agent-status-child-work-view'
import type { AgentChildRowModel } from '../../../../../../../shared/agent-status/presentation/agent-child-row-model'
import { backgroundTaskRowStopId } from '../../../../../../../shared/agent-status/presentation/background-tasks/background-task-roster'
import { workerDockKindLabel } from './worker-dock-labels'
import type { WorkerDockRowView } from './WorkerDockRow'

/** A provider row's dock state, one projection for its row and the chip's count alike. */
export function providerRowState(row: AgentChildRowModel): WorkerDockRowView['state'] {
  switch (row.displayState) {
    case 'failed':
      return 'failed'
    case 'interrupted':
      return 'unexpected'
    case 'idle':
    case 'done':
      return 'idle'
    case 'unverifiable':
      return 'unavailable'
    case 'waiting':
    case 'blocked':
      return 'coordinator'
    case 'monitoring':
    case 'working':
      return 'running'
  }
}

export function workerDockProviderRowId(
  sessionId: string,
  row: AgentChildRowModel,
  view: AgentChildWorkView | undefined
): string {
  return JSON.stringify([
    sessionId,
    row.kind,
    view ? `${row.id}:${view.invocation.invocationId}:${view.invocation.generation}` : row.id
  ])
}

export function workerDockProviderRow(
  t: Translate,
  row: AgentChildRowModel,
  view: AgentChildWorkView | undefined,
  sessionId: string,
  supportsTaskStop: boolean
): WorkerDockRowView {
  const state = providerRowState(row)
  return {
    id: workerDockProviderRowId(sessionId, row, view),
    dispatchId: row.id,
    source: sessionId,
    kind: row.kind,
    name: view?.name ?? row.agentType ?? workerDockKindLabel(t, row.kind),
    title: view?.description ?? agentChildRowName(row),
    model: row.model ?? null,
    state,
    changedAt: view?.settledAt ?? row.firstObservedAt,
    startedAt: row.firstObservedAt || null,
    reason: state === 'failed' || state === 'unexpected' ? (view?.lastMessage ?? null) : null,
    settlement: null,
    resultId: null,
    stoppable: backgroundTaskRowStopId(row, supportsTaskStop) !== null,
    providerId: row.providerId,
    ...(view && row.kind === 'command' ? { commandDetail: commandDetailTupleOf(view) } : {}),
    // Only orchestration workers carry the desktop-local owner gate.
    ownerActionsAvailable: true
  }
}
