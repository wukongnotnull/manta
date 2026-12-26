import type Database from '../sqlite/sync-database'
import { columnExists, tableExists } from '../opencode-usage/schema-helpers'

export type DevinUsageRow = {
  session_id: string
  chat_message: string
  /** Unix seconds recorded by the CLI; metadata.created_at is preferred when present. */
  node_created_at: number | null
  working_directory: string | null
  session_model: string | null
}

// json_valid guard: json_extract raises on malformed JSON, which would fail the whole scan.
const ASSISTANT_PREDICATE = `CASE WHEN json_valid(n.chat_message)
  THEN json_extract(n.chat_message, '$.role') END = 'assistant'`

export function hasDevinUsageTables(db: Database.Database): boolean {
  return tableExists(db, 'sessions') && tableExists(db, 'message_nodes')
}

export function selectDevinUsageRows(db: Database.Database): DevinUsageRow[] {
  if (!hasDevinUsageTables(db)) {
    return []
  }
  const hiddenPredicate = columnExists(db, 'sessions', 'hidden') ? 'AND s.hidden = 0' : ''
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: SELECT aliases match DevinUsageRow across supported schemas.
  return db
    .prepare(
      `SELECT n.session_id, n.chat_message, n.created_at AS node_created_at,
              s.working_directory, s.model AS session_model
       FROM message_nodes n
       JOIN sessions s ON s.id = n.session_id
       WHERE ${ASSISTANT_PREDICATE} ${hiddenPredicate}
       ORDER BY n.created_at, n.row_id`
    )
    .all() as DevinUsageRow[]
}
