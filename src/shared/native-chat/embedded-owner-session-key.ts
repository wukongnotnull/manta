import { parseExecutionHostId, type ExecutionHostId } from '../execution-host/execution-host'
import { isAgentSessionId } from '../agent-session/identity/agent-session-id'

export const DRAFT_EMBEDDED_OWNER_SESSION_KEY = 'new-session'

export function isPersistedEmbeddedOwnerSessionKey(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value !== DRAFT_EMBEDDED_OWNER_SESSION_KEY
}

export type EmbeddedOwnerSessionKeyParts = {
  hostId: ExecutionHostId
  sessionId: string
  sessionKey: string
}

function parsePrefixedOwnerSessionKey(
  sessionKey: string,
  prefix: 'ssh:' | 'runtime:'
): EmbeddedOwnerSessionKeyParts | null {
  if (!sessionKey.startsWith(prefix)) {
    return null
  }
  const delimiter = sessionKey.indexOf(':', prefix.length)
  if (delimiter === -1) {
    return null
  }
  const host = parseExecutionHostId(sessionKey.slice(0, delimiter))
  const sessionId = sessionKey.slice(delimiter + 1)
  return host && isAgentSessionId(sessionId) ? { hostId: host.id, sessionId, sessionKey } : null
}

/** Splits `${hostId}:${sessionId}` after the one encoded host prefix; host/target names never carry a raw colon. */
export function parseEmbeddedOwnerSessionKey(value: unknown): EmbeddedOwnerSessionKeyParts | null {
  if (!isPersistedEmbeddedOwnerSessionKey(value)) {
    return null
  }
  if (value.startsWith('local:')) {
    const sessionId = value.slice('local:'.length)
    return isAgentSessionId(sessionId) ? { hostId: 'local', sessionId, sessionKey: value } : null
  }
  return (
    parsePrefixedOwnerSessionKey(value, 'runtime:') ?? parsePrefixedOwnerSessionKey(value, 'ssh:')
  )
}
