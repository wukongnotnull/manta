import { expect, it, vi } from 'vitest'
import { STRUCTURED_AGENT_SESSION_SESSION_PRESENCE_METHOD } from './structured-agent-session-session-presence'
import type { RpcContext } from '../../../core'

it('counts unreadable records as present rather than deleted', async () => {
  const store = {
    getRecord: vi.fn((sessionId: string) =>
      sessionId === 'present-session' ? { sessionId } : null
    ),
    isSessionUnreadable: vi.fn((sessionId: string) => sessionId === 'unreadable-session')
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the handler reads only runtime.openAgentSessionRecordStore.
  const ctx = {
    runtime: { openAgentSessionRecordStore: async () => store }
  } as unknown as RpcContext

  const result = await STRUCTURED_AGENT_SESSION_SESSION_PRESENCE_METHOD.handler(
    { sessionIds: ['present-session', 'missing-session', 'unreadable-session'] },
    ctx
  )

  expect(result).toEqual({
    existingSessionIds: ['present-session', 'unreadable-session']
  })
})
