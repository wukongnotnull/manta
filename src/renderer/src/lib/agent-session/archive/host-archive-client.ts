import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { useAppStore } from '@/store'
import {
  fetchArchives,
  type ArchiveReply,
  type ArchiveRequest
} from '../../../../../shared/agent-session/session-archive'
import {
  toRuntimeExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import {
  archiveKey,
  listArchivedSessions,
  removeArchivedSession,
  saveArchivedSession,
  type ArchivedSession
} from './session-archive-store'

const versions = new Map<ExecutionHostId, number>()
function changed(hostId: ExecutionHostId) {
  versions.set(hostId, (versions.get(hostId) ?? 0) + 1)
}
function request(
  hostId: ExecutionHostId,
  params: ArchiveRequest | { action: 'relocate'; entry: ArchivedSession; workspaceId: string }
) {
  const target = structuredAgentSessionTargetForHost(hostId)
  if (!target) {
    throw new Error('Archive host unavailable')
  }
  return callRuntimeRpc<ArchiveReply>(target, 'session.archive', params, {
    timeoutMs: 10000,
    background: params.action === 'list' || params.action === 'import'
  })
}

export async function relocateArchivedChat(entry: ArchivedSession, workspaceId: string) {
  return (await request(entry.hostId, { action: 'relocate', entry, workspaceId })).applied === true
}
export async function saveToHost(entry: ArchivedSession) {
  const reply = await request(entry.hostId, { action: 'save', entry })
  if (!reply.applied || !reply.entries[0]) {
    throw new Error('Archive write refused')
  }
  changed(entry.hostId)
  entry.archivedAt = reply.entries[0].archivedAt
  entry.synced = true
  try {
    saveArchivedSession(entry)
  } catch {
    // The host already owns the durable record, even when the offline cache is full.
  }
}

export async function forgetArchive(entry: ArchivedSession) {
  const result = await request(entry.hostId, { action: 'remove', entry })
  changed(entry.hostId)
  removeArchivedSession(entry)
  return result.applied === true
}

export async function isCurrentOnHost(entry: ArchivedSession) {
  if (!entry.synced) {
    await request(entry.hostId, { action: 'import', entry })
  }
  return (await request(entry.hostId, { action: 'current', entry })).applied === true
}

async function syncHost(hostId: ExecutionHostId) {
  const version = versions.get(hostId)
  const local = (listArchivedSessions() ?? []).filter((row) => row.hostId === hostId)
  for (const entry of local) {
    if (!entry.synced) {
      await request(hostId, { action: 'import', entry })
    }
  }
  const rows = await fetchArchives((params) => request(hostId, params))
  if (versions.get(hostId) !== version) {
    return
  }
  const cached = new Map(local.map((row) => [archiveKey(row), row]))
  for (const row of rows) {
    const entry = { ...row, hostId, synced: true }
    const key = archiveKey(entry)
    const prev = cached.get(key)
    if (!prev?.synced || prev.archivedAt !== entry.archivedAt) {
      saveArchivedSession(entry)
    }
    cached.delete(key)
  }
  for (const old of cached.values()) {
    removeArchivedSession(old)
  }
}

export async function syncArchives() {
  const hosts: ExecutionHostId[] = [
    'local',
    ...useAppStore.getState().runtimeEnvironments.map((env) => toRuntimeExecutionHostId(env.id))
  ]
  const results = await Promise.allSettled(hosts.map(syncHost))
  return hosts.filter((_, i) => results[i].status === 'rejected')
}

export function watchArchiveChanges(refresh: (offline: ExecutionHostId[]) => void) {
  let active = true
  const update = () => {
    void syncArchives().then((offline) => {
      if (active) {
        refresh(offline)
      }
    })
  }
  const stop = installWindowVisibilityInterval({
    intervalMs: 15000,
    run: update,
    slowWhileUnfocused: true
  })
  return () => {
    active = false
    stop()
  }
}
