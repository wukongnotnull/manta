import type { WorkspaceSessionState } from './workspace-session-state-types'
import {
  WORKSPACE_SESSION_FIELD_OWNERSHIP,
  type WorkspaceSessionFieldOwnership
} from './workspace-session-host-field-ownership'
import { normalizeWorkspaceSessionKeyToWorkspaceId } from '../workspace/identity/workspace-scope'
import {
  buildWorktreeIdByFileId,
  buildWorktreeIdByTabId,
  worktreeIdForPaneKey
} from './workspace-session-host-records'

type KeyedRecord = Record<string, unknown>

function isRecord(value: unknown): value is KeyedRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function recordWorkspaceId(entry: unknown): string | null {
  const worktreeId = isRecord(entry) ? entry.worktreeId : null
  return typeof worktreeId === 'string' ? worktreeId : null
}

function browserPagesWorkspaceId(entry: unknown): string | null {
  const first: unknown = Array.isArray(entry) ? entry[0] : null
  return recordWorkspaceId(first)
}

/** Which workspace an entry of a scoped field belongs to; null for global and host-private fields. */
export function entryWorkspaceResolver(
  field: keyof WorkspaceSessionState,
  worktreeIdByTabId: Map<string, string>,
  worktreeIdByFileId: Map<string, string>
): ((key: string, entry: unknown) => string | null | undefined) | null {
  const ownership: WorkspaceSessionFieldOwnership = WORKSPACE_SESSION_FIELD_OWNERSHIP[field]
  switch (ownership) {
    case 'global':
    case 'hostPrivate':
      return null
    case 'worktreeKeyed':
    case 'worktreeArray':
      return (key) => key
    case 'tabKeyed':
      return (key) => worktreeIdByTabId.get(key)
    case 'paneKeyed':
      return (key) => worktreeIdForPaneKey(worktreeIdByTabId, key)
    case 'sleepingAgentKeyed':
    case 'surfaceTombstoneKeyed':
      // After tab/pane removal, route records by their own workspace field, matching the split.
      return (_key, entry) => recordWorkspaceId(entry)
    case 'browserWorkspaceKeyed':
      return (_key, entry) => browserPagesWorkspaceId(entry)
    case 'fileKeyed':
      return (key) => worktreeIdByFileId.get(key)
  }
}

export function filterWorkspaceRows(
  base: WorkspaceSessionState,
  keepsWorkspace: (workspaceId: string) => boolean
): WorkspaceSessionState {
  const worktreeIdByTabId = buildWorktreeIdByTabId(base)
  const worktreeIdByFileId = buildWorktreeIdByFileId(base)
  const next: KeyedRecord = { ...base }
  for (const field of SESSION_FIELDS) {
    const workspaceOf = entryWorkspaceResolver(field, worktreeIdByTabId, worktreeIdByFileId)
    const keeps = (key: string, entry: unknown): boolean =>
      keepsWorkspace(normalizeWorkspaceSessionKeyToWorkspaceId(workspaceOf?.(key, entry) ?? ''))
    const value: unknown = base[field]
    if (!workspaceOf || !value) {
      continue
    }
    next[field] = Array.isArray(value)
      ? value.filter((id: string) => keeps(id, id))
      : Object.fromEntries(Object.entries(value).filter(([key, entry]) => keeps(key, entry)))
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: every field is the base's own value or a filtered copy of it.
  return next as WorkspaceSessionState
}

export function withoutWorkspaces(
  base: WorkspaceSessionState,
  workspaceIds: ReadonlySet<string>
): WorkspaceSessionState {
  return filterWorkspaceRows(base, (workspaceId) => !workspaceIds.has(workspaceId))
}

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: Object.keys over the ownership table yields exactly the session field names it is keyed by.
export const SESSION_FIELDS = Object.keys(
  WORKSPACE_SESSION_FIELD_OWNERSHIP
) as (keyof WorkspaceSessionState)[]
