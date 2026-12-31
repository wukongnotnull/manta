import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import {
  buildAgentChildRowModels,
  buildLegacyTaskRowModels,
  type AgentChildRowContext,
  type AgentChildRowModel
} from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import type { WorkerDockGlyph as WorkerDockGlyphKind } from '@/components/native-chat/tools/tasks/dock/worker-dock-card-order'

const REPORTED_ROW_CONTEXT: AgentChildRowContext = {
  parentEvidenceFresh: true,
  transportObservation: 'live',
  parentObservedAt: 0,
  hostClockOffsetMs: 0
}

export function inventoryRows(
  inventory: AgentSessionBackgroundTaskState,
  context: AgentChildRowContext | undefined
): AgentChildRowModel[] {
  return inventory.children !== undefined
    ? buildAgentChildRowModels(inventory.children, context ?? REPORTED_ROW_CONTEXT)
    : buildLegacyTaskRowModels(inventory.tasks ?? [], inventory.settledTasks ?? [])
}

function hasLiveWork(row: AgentChildRowModel): boolean {
  return !row.settled || row.owned.some(hasLiveWork)
}

export function countRows(rows: readonly AgentChildRowModel[]): number {
  return rows.reduce((count, row) => count + 1 + countRows(row.owned), 0)
}

export function splitRows(rows: readonly AgentChildRowModel[]): {
  running: AgentChildRowModel[]
  settled: AgentChildRowModel[]
} {
  const running = rows.filter(hasLiveWork)
  const settled = rows.filter((row) => !hasLiveWork(row))
  running.sort(
    (left, right) =>
      left.firstObservedAt - right.firstObservedAt ||
      (left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
  )
  settled.sort(
    (left, right) =>
      (right.settledAt ?? right.firstObservedAt) - (left.settledAt ?? left.firstObservedAt) ||
      (left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
  )
  return { running, settled }
}

export function glyphFor(row: AgentChildRowModel): WorkerDockGlyphKind {
  switch (row.displayState) {
    case 'failed':
      return 'failed'
    case 'working':
    case 'monitoring':
      return 'running'
    case 'waiting':
    case 'blocked':
    case 'unverifiable':
      return 'queued'
    case 'done':
    case 'idle':
    case 'interrupted':
      return 'done'
  }
}

export function stateClass(row: AgentChildRowModel): string {
  switch (row.displayState) {
    case 'failed':
      return 'text-destructive'
    case 'waiting':
    case 'blocked':
      return 'text-status-warning-text'
    case 'working':
    case 'monitoring':
      return 'text-agent-working-text'
    case 'done':
    case 'idle':
    case 'interrupted':
    case 'unverifiable':
      return 'text-chat-hint'
  }
}
