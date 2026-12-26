import { defineMethod } from '../../../core'
import { SessionPresenceParams } from '../../../../../../shared/rpc-contract/structured-agent-session/structured-agent-session-params'
import { requireStructuredCapability } from '../creation/structured-agent-session-gate'

export const STRUCTURED_AGENT_SESSION_SESSION_PRESENCE_METHOD = defineMethod({
  name: 'agentSession.sessionPresence',
  permission: 'workspace',
  share: 'not-shared',
  params: SessionPresenceParams,
  handler: async (params, ctx) => {
    requireStructuredCapability(ctx)
    const store = await ctx.runtime.openAgentSessionRecordStore()
    return {
      existingSessionIds: params.sessionIds.filter(
        (sessionId) => Boolean(store.getRecord(sessionId)) || store.isSessionUnreadable(sessionId)
      )
    }
  }
})
