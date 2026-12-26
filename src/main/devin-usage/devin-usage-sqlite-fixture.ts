import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import SyncDatabase from '../sqlite/sync-database'

// Mirrors the real devin/cli/sessions.db schema (Devin CLI 3000.18.x) closely enough for the
// scan queries; foreign keys and FTS triggers are omitted.
const DEVIN_TABLES = `
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    working_directory TEXT NOT NULL,
    backend_type TEXT NOT NULL,
    model TEXT NOT NULL,
    agent_mode TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_activity_at INTEGER NOT NULL,
    title TEXT,
    main_chain_id INTEGER,
    shell_last_seen_index INTEGER DEFAULT 0,
    cogs_json TEXT,
    workspace_dirs TEXT,
    hidden INTEGER NOT NULL DEFAULT 0,
    metadata TEXT
  );
  CREATE TABLE message_nodes (
    row_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    node_id INTEGER NOT NULL,
    parent_node_id INTEGER,
    chat_message TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    metadata TEXT,
    UNIQUE(session_id, node_id)
  );
`

export const DEVIN_USAGE_FIXTURE_EPOCH_S = 1_740_000_000

export type DevinUsageFixtureDimension = {
  uid: string
  groupTitle: string
  label: string
  value: number
  prefix?: string
  tail?: string
}

export type DevinUsageFixtureMessage = {
  sessionId: string
  role?: 'assistant' | 'user' | 'system' | 'tool'
  createdAtS?: number
  metrics?: {
    input_tokens?: number | null
    output_tokens?: number | null
    cache_read_tokens?: number | null
    cache_creation_tokens?: number | null
  } | null
  generationModel?: string | null
  /** ISO string recorded under $.metadata.created_at; null stores nothing. */
  metadataCreatedAt?: string | null
  dimensions?: readonly DevinUsageFixtureDimension[]
  /** Replaces the serialized chat_message, e.g. to store malformed JSON. */
  rawChatMessage?: string
}

export type DevinUsageFixtureSession = {
  id: string
  workingDirectory: string
  model?: string
  hidden?: boolean
  createdAtS?: number
}

export type DevinUsageFixtureSpec = {
  sessions?: readonly DevinUsageFixtureSession[]
  messages?: readonly DevinUsageFixtureMessage[]
  /** Create only the sessions table, to exercise missing-table downgrade. */
  omitMessageNodes?: boolean
}

function serializeChatMessage(message: DevinUsageFixtureMessage): string {
  if (message.rawChatMessage !== undefined) {
    return message.rawChatMessage
  }
  const metadata: Record<string, unknown> = {}
  if (message.metrics !== undefined && message.metrics !== null) {
    metadata.metrics = message.metrics
  }
  if (message.generationModel !== undefined) {
    metadata.generation_model = message.generationModel
  }
  if (message.metadataCreatedAt !== undefined && message.metadataCreatedAt !== null) {
    metadata.created_at = message.metadataCreatedAt
  }
  if (message.dimensions) {
    metadata.response_dimensions = message.dimensions.map((dimension) => ({
      uid: dimension.uid,
      group_title: dimension.groupTitle,
      kind: {
        CumulativeMetric: {
          label: dimension.label,
          value: dimension.value,
          tail: dimension.tail ?? '',
          plural_tail: dimension.tail ?? '',
          prefix: dimension.prefix ?? ''
        }
      }
    }))
  }
  return JSON.stringify({
    message_id: 'msg',
    role: message.role ?? 'assistant',
    content: '',
    metadata
  })
}

export function writeDevinUsageDatabase(dbPath: string, spec: DevinUsageFixtureSpec): void {
  mkdirSync(dirname(dbPath), { recursive: true })
  const db = new SyncDatabase(dbPath)
  try {
    db.exec(
      spec.omitMessageNodes
        ? `CREATE TABLE sessions (
             id TEXT PRIMARY KEY, working_directory TEXT NOT NULL, backend_type TEXT NOT NULL,
             model TEXT NOT NULL, agent_mode TEXT NOT NULL, created_at INTEGER NOT NULL,
             last_activity_at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0
           );`
        : DEVIN_TABLES
    )
    const insertSession = db.prepare(
      `INSERT INTO sessions (id, working_directory, backend_type, model, agent_mode,
         created_at, last_activity_at, hidden)
       VALUES (?, ?, 'acp', ?, 'chat', ?, ?, ?)`
    )
    for (const session of spec.sessions ?? []) {
      const created = session.createdAtS ?? DEVIN_USAGE_FIXTURE_EPOCH_S
      insertSession.run(
        session.id,
        session.workingDirectory,
        session.model ?? 'swe-2-medium',
        created,
        created,
        session.hidden ? 1 : 0
      )
    }
    if (!spec.omitMessageNodes) {
      const insertMessage = db.prepare(
        `INSERT INTO message_nodes (session_id, node_id, chat_message, created_at)
         VALUES (?, ?, ?, ?)`
      )
      const nodeIds = new Map<string, number>()
      ;(spec.messages ?? []).forEach((message, index) => {
        const nodeId = (nodeIds.get(message.sessionId) ?? 0) + 1
        nodeIds.set(message.sessionId, nodeId)
        insertMessage.run(
          message.sessionId,
          nodeId,
          serializeChatMessage(message),
          message.createdAtS ?? DEVIN_USAGE_FIXTURE_EPOCH_S + index
        )
      })
    }
  } finally {
    db.close()
  }
}
