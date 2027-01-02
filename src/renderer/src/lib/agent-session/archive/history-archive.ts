import {
  listArchivedSessions,
  subscribeToArchive,
  type ArchivedSession
} from './session-archive-store'
import type { AiVaultSession } from '../../../../../shared/ai-vault/contracts/ai-vault-types'
import { providerSessionLocatorIdentifies } from '../../../../../shared/agent-session/lifecycle/resume/agent-provider-session-equality'
import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'

let entries: ArchivedSession[] | undefined
export function cachedArchives() {
  if (!entries) {
    const current = listArchivedSessions()
    if (
      !current ||
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    ) {
      return current ?? []
    }
    entries = current
    subscribeToArchive(() => {
      entries = listArchivedSessions() ?? []
    })
  }
  return entries
}
export function historyArchive(session: AiVaultSession) {
  return cachedArchives().find(
    (v) =>
      v.hostId === session.executionHostId &&
      (v.kind === 'chat'
        ? v.sessionId === session.structuredSession?.sessionId
        : !session.structuredSession &&
          v.agent === session.agent &&
          v.providerSession.id === session.sessionId &&
          (!providerSessionLocatorIdentifies(v.agent) ||
            session.filePath === v.providerSession.transcriptPath))
  )
}
export function retireMatchingArchive(
  host: ExecutionHostId,
  match: (entry: ArchivedSession) => boolean
) {
  for (const row of cachedArchives()) {
    if (row.hostId === host && match(row)) {
      void import('./host-archive-client')
        .then(({ forgetArchive }) => forgetArchive(row))
        .catch(() => undefined)
    }
  }
}
