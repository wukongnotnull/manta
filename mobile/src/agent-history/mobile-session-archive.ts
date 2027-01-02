import { isAiVaultAgent } from '../../../src/shared/ai-vault/contracts/ai-vault-types'
import { archiveIdentity } from '../../../src/shared/agent-session/session-archive'
import type { OrcaChatDeleteResult } from '../../../src/shared/agent-session/chat-deletion/orca-chat-delete'
import type { AiVaultDeleteSessionResult } from '../../../src/shared/ai-vault/contracts/ai-vault-session-deletion'
import { useEffect, useState } from 'react'
import {
  fetchArchives,
  readArchiveRecord,
  type ArchiveRecord,
  type ArchiveRequest,
  type ArchiveReply
} from '../../../src/shared/agent-session/session-archive'
import {
  isResumableTuiAgent,
  normalizeAgentProviderSession
} from '../../../src/shared/agent-session/lifecycle/agent-session-resume'
import { providerSessionLocatorIdentifies } from '../../../src/shared/agent-session/lifecycle/resume/agent-provider-session-equality'
import type { AiVaultSession } from '../../../src/shared/ai-vault/contracts/ai-vault-types'
import type { MobileSessionTab } from '../session/tabs/mobile-session-tabs'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { callAgentSession } from '../session/native-chat/agent-session/mobile-structured-agent-session-rpc'

export async function mobileArchive(
  client: RpcClient,
  params: ArchiveRequest
): Promise<ArchiveReply> {
  const result = await callAgentSession<ArchiveReply>(client, 'session.archive', params, 10000, {
    failWhenDisconnected: true
  })
  if (!Array.isArray(result.entries)) {
    throw new Error('Invalid archive response')
  }
  return {
    ...result,
    entries: result.entries.map((v) => {
      const row = readArchiveRecord(v)
      if (!row) {
        throw new Error('Invalid archive record')
      }
      return row
    })
  }
}

export function mobileArchiveTarget(
  tab: MobileSessionTab,
  worktreeId: string
): ArchiveRecord | null {
  if (tab.type !== 'terminal' && tab.type !== 'agent-session') {
    return null
  }
  const common = {
    worktreeId,
    workspaceName: worktreeId.split(/[\\/]/).pop() || worktreeId,
    title: tab.title,
    pinned: !!tab.isPinned,
    archivedAt: Date.now()
  }
  if (tab.type === 'agent-session') {
    return { ...common, kind: 'chat', agent: tab.agent, sessionId: tab.sessionId }
  }
  const status = tab.agentStatus
  const agent = status?.agentType ?? tab.launchAgent
  const providerSession = normalizeAgentProviderSession(status?.providerSession)
  if (
    !providerSession ||
    !isResumableTuiAgent(agent) ||
    status?.resumeRetired ||
    status?.terminalResumeEligible === false ||
    status?.executionHost === 'shared'
  ) {
    return null
  }
  return { ...common, kind: 'terminal', agent, providerSession }
}

export function canArchiveMobileTab(tab: MobileSessionTab) {
  return !!mobileArchiveTarget(tab, 'active')
}
export function mobileHistoryRecord(row: ArchiveRecord, session: AiVaultSession) {
  return row.kind === 'chat'
    ? session.structuredSession?.sessionId === row.sessionId
    : !session.structuredSession &&
        session.agent === row.agent &&
        session.sessionId === row.providerSession.id &&
        (!providerSessionLocatorIdentifies(row.agent) ||
          row.providerSession.transcriptPath === session.filePath)
}
export async function restoredMobileSession(client: RpcClient, session: AiVaultSession) {
  const rows = await fetchArchives((params) => mobileArchive(client, params))
  for (const entry of rows) {
    if (mobileHistoryRecord(entry, session)) {
      await mobileArchive(client, { action: 'remove', entry })
    }
  }
}

export function useMobileArchives(client: RpcClient | null, connected: boolean) {
  const [rows, setRows] = useState<ArchiveRecord[]>([])
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    setRows([])
    if (!client || !connected) {
      return
    }
    let alive = true
    const refresh = () =>
      void fetchArchives((params) => mobileArchive(client, params)).then(
        (values) => {
          if (alive) {
            setRows(values)
            setUnavailable(false)
          }
        },
        () => {
          if (alive) {
            setUnavailable(true)
          }
        }
      )
    refresh()
    const timer = setInterval(refresh, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [client, connected])
  return { rows, unavailable, setRows }
}

export function archivedHistoryRow(
  row: ArchiveRecord,
  history: readonly AiVaultSession[]
): AiVaultSession | null {
  const session = history.find((s) => mobileHistoryRecord(row, s))
  if (session) {
    return session
  }
  if (!isAiVaultAgent(row.agent)) {
    return null
  }
  const chat = row.kind === 'chat'
  return {
    id: archiveIdentity(row),
    executionHostId: 'local',
    agent: row.agent,
    sessionId: chat ? row.sessionId : row.providerSession.id,
    title: row.title,
    cwd: chat ? null : (row.providerSession.cwd ?? null),
    filePath: chat ? '' : (row.providerSession.transcriptPath ?? ''),
    branch: null,
    model: null,
    codexHome: null,
    createdAt: null,
    updatedAt: null,
    modifiedAt: new Date(row.archivedAt).toISOString(),
    messageCount: 0,
    totalTokens: 0,
    previewMessages: [],
    queuedMessageCount: 0,
    subagentTranscriptCount: 0,
    resumeCommand: '',
    subagent: null,
    ...(chat
      ? { structuredSession: { sessionId: row.sessionId, workspaceId: row.worktreeId } }
      : {})
  }
}
export async function deleteMobileArchive(client: RpcClient, entry: ArchiveRecord) {
  if (!(await mobileArchive(client, { action: 'current', entry })).applied) {
    return false
  }
  if (entry.kind === 'chat') {
    const result = await callAgentSession<OrcaChatDeleteResult>(
      client,
      'agentSession.delete',
      { sessionId: entry.sessionId },
      120000,
      { failWhenDisconnected: true }
    )
    return result.outcome === 'deleted' || result.reason === 'not-found'
  }
  const filePath = entry.providerSession.transcriptPath
  if (!filePath) {
    return false
  }
  const result = await callAgentSession<AiVaultDeleteSessionResult>(
    client,
    'aiVault.deleteSession',
    { agent: entry.agent, sessionId: entry.providerSession.id, filePath },
    120000,
    { failWhenDisconnected: true }
  )
  return result.outcome === 'deleted'
}
