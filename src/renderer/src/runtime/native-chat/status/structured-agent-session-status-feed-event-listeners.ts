import type { AgentSessionStatusEvent } from '../../../../../shared/agent-session/agent-session-wire'

/** Synchronous listener fan-out: one failing lifecycle reader must not block deletion evidence for others. */
export function createStructuredAgentSessionStatusFeedEventListeners(): {
  emit: (event: AgentSessionStatusEvent) => void
  subscribeRemovals: (listener: (sessionIds: readonly string[]) => void) => () => void
  subscribeSnapshots: (listener: () => void) => () => void
} {
  const removalListeners = new Set<(sessionIds: readonly string[]) => void>()
  const snapshotListeners = new Set<() => void>()
  return {
    emit: (event) => {
      if (event.type === 'snapshot') {
        for (const listener of snapshotListeners) {
          try {
            listener()
          } catch (error) {
            console.warn('[structured-session-status] snapshot listener failed', error)
          }
        }
      } else if (event.type === 'removed') {
        for (const listener of removalListeners) {
          try {
            listener(event.sessionIds)
          } catch (error) {
            console.warn('[structured-session-status] removal listener failed', error)
          }
        }
      }
    },
    subscribeRemovals: (listener) => {
      removalListeners.add(listener)
      return () => removalListeners.delete(listener)
    },
    subscribeSnapshots: (listener) => {
      snapshotListeners.add(listener)
      return () => snapshotListeners.delete(listener)
    }
  }
}
