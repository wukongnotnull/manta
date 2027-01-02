import { isAgentSessionId } from './identity/agent-session-id'
import {
  isResumableTuiAgent,
  normalizeAgentProviderSession,
  type AgentProviderSessionMetadata,
  type ResumableTuiAgent
} from './lifecycle/agent-session-resume'
import { providerSessionLocatorIdentifies } from './lifecycle/resume/agent-provider-session-equality'
import { isPersonWorkspaceKey } from '../workspace/identity/person-workspace-key'

export type ArchivedTerminal = {
  kind: 'terminal'
  agent: ResumableTuiAgent
  providerSession: AgentProviderSessionMetadata
}
export type ArchiveRecord = {
  worktreeId: string
  title: string
  workspaceName: string
  pinned: boolean
  archivedAt: number
  automatic?: boolean
  project?: string
} & ({ kind: 'chat'; sessionId: string; agent?: string } | ArchivedTerminal)

export function archiveIdentity(entry: ArchiveRecord, hostId?: string): string {
  return JSON.stringify([
    ...(hostId ? [hostId] : []),
    entry.worktreeId,
    entry.kind,
    ...(entry.kind === 'chat'
      ? [entry.sessionId]
      : [
          entry.agent,
          entry.providerSession.key,
          entry.providerSession.id,
          providerSessionLocatorIdentifies(entry.agent)
            ? entry.providerSession.transcriptPath
            : null
        ])
  ])
}

export function isArchivableWorkspace(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && !isPersonWorkspaceKey(id)
}

export function readArchiveRecord(value: unknown): ArchiveRecord | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const v = value as Record<string, unknown>
  if (
    !isArchivableWorkspace(v.worktreeId) ||
    typeof v.title !== 'string' ||
    typeof v.workspaceName !== 'string' ||
    typeof v.pinned !== 'boolean' ||
    typeof v.archivedAt !== 'number' ||
    !Number.isSafeInteger(v.archivedAt) ||
    v.archivedAt <= 0
  ) {
    return null
  }
  const common = {
    worktreeId: v.worktreeId,
    title: v.title,
    workspaceName: v.workspaceName,
    pinned: v.pinned,
    archivedAt: v.archivedAt,
    ...(v.automatic === true ? { automatic: true } : {}),
    ...(typeof v.project === 'string' ? { project: v.project } : {})
  }
  if (v.kind === 'chat' && isAgentSessionId(v.sessionId)) {
    return {
      ...common,
      kind: 'chat',
      sessionId: v.sessionId,
      ...(typeof v.agent === 'string' ? { agent: v.agent } : {})
    }
  }
  const providerSession = normalizeAgentProviderSession(v.providerSession)
  return v.kind === 'terminal' && isResumableTuiAgent(v.agent) && providerSession
    ? { ...common, kind: 'terminal', agent: v.agent, providerSession }
    : null
}

export type ArchiveRequest =
  | { action: 'list'; offset?: number }
  | { action: 'save' | 'remove' | 'import' | 'current'; entry: ArchiveRecord }
export type ArchiveReply = { entries: ArchiveRecord[]; more?: boolean; applied?: boolean }
export async function fetchArchives(
  call: (params: ArchiveRequest) => Promise<ArchiveReply>
): Promise<ArchiveRecord[]> {
  const rows: ArchiveRecord[] = []
  for (;;) {
    const page = await call({ action: 'list', offset: rows.length })
    rows.push(...page.entries)
    if (!page.more || !page.entries.length) {
      return rows
    }
  }
}
