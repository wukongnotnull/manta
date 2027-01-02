import type { AgentSessionBackgroundTaskState } from '../../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import type {
  NativeChatMessage,
  NativeChatSubagentEntry
} from '../../../../../../shared/native-chat/native-chat-types'
import { namedSubagents } from '../../../../../../shared/native-chat/transcript/subagents/native-chat-subagent-items'
import { normalizeSubagentState } from '../../../../../../shared/native-chat/transcript/subagents/native-chat-subagent-summary'
import {
  buildAgentChildRowModels,
  buildLegacyTaskRowModels,
  type AgentChildRowContext,
  type AgentChildRowModel
} from '../../../../../../shared/agent-status/presentation/agent-child-row-model'
import type { WorkerDockGlyph as WorkerDockGlyphKind } from '@/components/native-chat/tools/tasks/dock/worker-dock-card-order'
import type { WorkerDockRowView } from '../../tools/tasks/dock/WorkerDockRow'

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

/** A transcript can outlive the host's task inventory. It grants no authority to stop a run. */
export function transcriptAgentRow(
  agentId: string,
  messages: readonly NativeChatMessage[],
  entry: NativeChatSubagentEntry | undefined,
  unnamed: string
): AgentChildRowModel {
  if (!entry) {
    for (const message of messages) {
      entry = message.blocks.flatMap(namedSubagents).find((agent) => agent.id === agentId)
      if (entry) {
        break
      }
    }
  }
  const state = entry ? normalizeSubagentState(entry.state) : 'unverifiable'
  return {
    id: agentId,
    providerId: agentId,
    kind: 'agent',
    name: entry?.label ?? unnamed,
    displayState: state === 'completed' ? 'done' : state === 'stopped' ? 'interrupted' : state,
    model: entry?.model,
    totalTokens: entry?.tokens,
    detail: entry?.lastMessage ? { kind: 'message', text: entry.lastMessage } : null,
    firstObservedAt: entry?.startedAt ?? 0,
    recencyAt: entry?.settledAt ?? entry?.startedAt ?? 0,
    settledAt: entry?.settledAt,
    settled: state !== 'working',
    canStop: false,
    owned: []
  }
}

/** The dock retains failures independently of the session inventory, without a live task handle. */
export function retainedTaskFailure(row: WorkerDockRowView): AgentChildRowModel | undefined {
  if (!row.settlement || row.kind === 'worker') {
    return undefined
  }
  return {
    id: row.id,
    kind: row.kind,
    displayState: 'failed',
    name: row.title || row.name,
    detail: row.reason ? { kind: 'message', text: row.reason } : null,
    firstObservedAt: row.startedAt ?? 0,
    recencyAt: row.changedAt ?? 0,
    settledAt: row.changedAt ?? undefined,
    settled: true,
    canStop: false,
    owned: []
  }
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
