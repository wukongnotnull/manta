import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import {
  buildAgentChildRowModels,
  buildLegacyAgentChildRowModels,
  buildLegacyTaskRowModels,
  type AgentChildRowContext,
  type AgentChildRowModel
} from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import type { WorkerDockGlyph as WorkerDockGlyphKind } from '@/components/native-chat/tools/tasks/dock/worker-dock-card-order'
import { structuredSessionChildRowContext } from '@/components/native-chat/tools/tasks/use-structured-session-child-row-context'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'

const REPORTED_ROW_CONTEXT: AgentChildRowContext = {
  parentEvidenceFresh: true,
  transportObservation: 'live',
  parentObservedAt: 0,
  hostClockOffsetMs: 0
}

export type SessionRows = {
  id: string
  title: string
  rows: AgentChildRowModel[]
  hostClockOffsetMs: number
  incomplete?: boolean
}

export function inventoryRows(
  inventory: AgentSessionBackgroundTaskState,
  context: AgentChildRowContext | undefined
): AgentChildRowModel[] {
  return inventory.children !== undefined
    ? buildAgentChildRowModels(inventory.children, context ?? REPORTED_ROW_CONTEXT)
    : buildLegacyTaskRowModels(inventory.tasks ?? [], inventory.settledTasks ?? [])
}

export function workspaceEntryRows(row: DashboardAgentRow, now: number): AgentChildRowModel[] {
  const context = structuredSessionChildRowContext(row.entry, now)
  return row.entry.children !== undefined
    ? buildAgentChildRowModels(row.entry.children, context)
    : buildLegacyAgentChildRowModels(row.entry.subagents ?? [], context)
}

function hasLiveWork(row: AgentChildRowModel): boolean {
  return !row.settled || row.owned.some(hasLiveWork)
}

function eachRow(
  rows: readonly AgentChildRowModel[],
  visit: (row: AgentChildRowModel) => void
): void {
  for (const row of rows) {
    visit(row)
    eachRow(row.owned, visit)
  }
}

export function countRows(
  rows: readonly AgentChildRowModel[],
  predicate: (row: AgentChildRowModel) => boolean
): number {
  let count = 0
  eachRow(rows, (row) => {
    if (predicate(row)) {
      count += 1
    }
  })
  return count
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
