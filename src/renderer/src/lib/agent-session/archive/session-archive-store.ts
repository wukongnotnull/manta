import { providerSessionLocatorIdentifies } from '../../../../../shared/agent-session/lifecycle/resume/agent-provider-session-equality'
import { isAgentSessionId } from '../../../../../shared/agent-session/identity/agent-session-id'
import {
  isResumableTuiAgent,
  normalizeAgentProviderSession,
  type AgentProviderSessionMetadata,
  type ResumableTuiAgent
} from '../../../../../shared/agent-session/lifecycle/agent-session-resume'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'

export type ArchivedTerminal = {
  kind: 'terminal'
  agent: ResumableTuiAgent
  providerSession: AgentProviderSessionMetadata
}

export type ArchivedSession = {
  hostId: ExecutionHostId
  worktreeId: string
  workspaceName: string
  title: string
  archivedAt: number
  pinned: boolean
} & ({ kind: 'chat'; sessionId: string } | ArchivedTerminal)

const PREFIX = 'manta.sessionArchive.v1.'
const changes = new EventTarget()

// One key per conversation so independent windows never rewrite each other's archive.
export function archiveKey(entry: ArchivedSession): string {
  const identity =
    entry.kind === 'chat'
      ? [entry.sessionId]
      : [
          entry.agent,
          entry.providerSession.key,
          entry.providerSession.id,
          providerSessionLocatorIdentifies(entry.agent)
            ? entry.providerSession.transcriptPath
            : null
        ]
  return PREFIX + JSON.stringify([entry.hostId, entry.worktreeId, entry.kind, ...identity])
}

const active = new Set<string>()

// Serialize a close and a concurrent restore across windows, including the host acknowledgement.
export async function withArchiveLock<T>(
  entry: ArchivedSession,
  action: () => Promise<T>
): Promise<T | undefined> {
  const key = archiveKey(entry)
  if (active.has(key)) {
    return
  }
  active.add(key)
  try {
    return await (navigator.locks ? navigator.locks.request(key, action) : action())
  } finally {
    active.delete(key)
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function decode(raw: string): ArchivedSession | null {
  const data: unknown = JSON.parse(raw)
  if (!isRecord(data)) {
    return null
  }
  const host = typeof data.hostId === 'string' && parseExecutionHostId(data.hostId)
  if (
    !host ||
    typeof data.worktreeId !== 'string' ||
    !data.worktreeId ||
    typeof data.workspaceName !== 'string' ||
    typeof data.title !== 'string' ||
    typeof data.archivedAt !== 'number' ||
    !Number.isFinite(data.archivedAt) ||
    typeof data.pinned !== 'boolean'
  ) {
    return null
  }
  const common = {
    hostId: host.id,
    worktreeId: data.worktreeId,
    workspaceName: data.workspaceName,
    title: data.title,
    archivedAt: data.archivedAt,
    pinned: data.pinned
  }
  if (data.kind === 'chat' && isAgentSessionId(data.sessionId)) {
    return { ...common, kind: 'chat', sessionId: data.sessionId }
  }
  const providerSession = normalizeAgentProviderSession(data.providerSession)
  return data.kind === 'terminal' && isResumableTuiAgent(data.agent) && providerSession
    ? { ...common, kind: 'terminal', agent: data.agent, providerSession }
    : null
}

export function listArchivedSessions(): ArchivedSession[] | null {
  const entries: ArchivedSession[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(PREFIX)) {
        continue
      }
      const raw = localStorage.getItem(key)
      if (raw) {
        try {
          const entry = decode(raw)
          if (entry && key === archiveKey(entry)) {
            entries.push(entry)
          }
        } catch {
          // One damaged record must not hide other conversations.
        }
      }
    }
  } catch {
    return null
  }
  return entries.sort((a, b) => b.archivedAt - a.archivedAt)
}

export function subscribeToArchive(listener: () => void): () => void {
  const onStorage = (event: StorageEvent): void => {
    if (event.key === null || event.key.startsWith(PREFIX)) {
      listener()
    }
  }
  changes.addEventListener('change', listener)
  window.addEventListener('storage', onStorage)
  return () => {
    changes.removeEventListener('change', listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function isCurrentArchive(entry: ArchivedSession): boolean {
  const raw = localStorage.getItem(archiveKey(entry))
  return raw !== null && decode(raw)?.archivedAt === entry.archivedAt
}

export function removeArchivedSession(entry: ArchivedSession): void {
  if (isCurrentArchive(entry)) {
    localStorage.removeItem(archiveKey(entry))
    changes.dispatchEvent(new Event('change'))
  }
}

export function saveArchivedSession(entry: ArchivedSession): () => void {
  const key = archiveKey(entry)
  const previous = localStorage.getItem(key)
  const raw = JSON.stringify(entry)
  localStorage.setItem(key, raw)
  changes.dispatchEvent(new Event('change'))
  return () => {
    if (localStorage.getItem(key) !== raw) {
      return
    }
    if (previous === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, previous)
    }
    changes.dispatchEvent(new Event('change'))
  }
}
