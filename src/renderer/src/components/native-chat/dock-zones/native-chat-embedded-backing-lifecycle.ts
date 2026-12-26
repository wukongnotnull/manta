import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { useAppStore } from '@/store/index'
import { structuredAgentSessionTargetForHost } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { getStructuredAgentSessionStatusFeed } from '@/runtime/native-chat/status/structured-agent-session-status-feed'
import {
  cleanupOrphanedNativeChatEmbeddedBacking,
  persistedNativeChatEmbeddedOwnerSessions,
  probeNativeChatEmbeddedOwnerPresence
} from './native-chat-embedded-backing-cleanup'

const SEAM_OWNING_STORE_FIELDS = [
  'chatDockLayoutBySessionId',
  'tabsByWorktree',
  'browserTabsByWorktree'
] as const

type HostWatch = {
  deactivate: () => void
  unsubscribeRemovals: () => void
  unsubscribeSnapshots: () => void
}

const watches = new Map<string, HostWatch>()
const probingHosts = new Set<string>()
let stopLifecycle: (() => void) | null = null

function ownerSessions(hostId: string): Map<string, string> | undefined {
  return persistedNativeChatEmbeddedOwnerSessions(useAppStore.getState()).get(hostId)
}

function retireIfStillOwned(hostId: string, sessionId: string, sessionKey: string): void {
  if (ownerSessions(hostId)?.get(sessionId) === sessionKey) {
    cleanupOrphanedNativeChatEmbeddedBacking(new Set([sessionKey]))
  }
}

function retireRemovedSessions(hostId: string, sessionIds: readonly string[]): void {
  const sessions = ownerSessions(hostId)
  if (!sessions) {
    return
  }
  for (const sessionId of sessionIds) {
    const sessionKey = sessions.get(sessionId)
    if (sessionKey) {
      retireIfStillOwned(hostId, sessionId, sessionKey)
    }
  }
}

async function probeHost(hostId: string): Promise<void> {
  if (probingHosts.has(hostId)) {
    return
  }
  const sessions = ownerSessions(hostId)
  if (!sessions) {
    return
  }
  probingHosts.add(hostId)
  try {
    const present = await probeNativeChatEmbeddedOwnerPresence(hostId, [...sessions.keys()])
    if (!present) {
      return
    }
    for (const [sessionId, sessionKey] of sessions) {
      if (!present.has(sessionId)) {
        retireIfStillOwned(hostId, sessionId, sessionKey)
      }
    }
  } finally {
    probingHosts.delete(hostId)
  }
}

function disposeWatch(hostId: string): void {
  const watch = watches.get(hostId)
  if (!watch) {
    return
  }
  watches.delete(hostId)
  watch.unsubscribeSnapshots()
  watch.unsubscribeRemovals()
  watch.deactivate()
}

function syncWatches(): Map<string, Map<string, string>> {
  const owners = persistedNativeChatEmbeddedOwnerSessions(useAppStore.getState())
  for (const hostId of owners.keys()) {
    if (watches.has(hostId)) {
      continue
    }
    const target = structuredAgentSessionTargetForHost(hostId)
    if (!target) {
      continue
    }
    const feed = getStructuredAgentSessionStatusFeed(target)
    const unsubscribeRemovals = feed.subscribeRemovals((sessionIds) => {
      queueMicrotask(() => retireRemovedSessions(hostId, sessionIds))
    })
    const unsubscribeSnapshots = feed.subscribeSnapshots(() => {
      queueMicrotask(() => void probeHost(hostId))
    })
    const deactivate = feed.activate()
    watches.set(hostId, { deactivate, unsubscribeRemovals, unsubscribeSnapshots })
  }
  for (const hostId of watches.keys()) {
    if (!owners.has(hostId)) {
      disposeWatch(hostId)
    }
  }
  return owners
}

/** Keeps owner-keyed backing aligned with host deletions without polling or waking unavailable hosts. */
export function startNativeChatEmbeddedBackingLifecycle(): () => void {
  if (stopLifecycle) {
    return stopLifecycle
  }
  const unsubscribeStore = subscribeAppStoreKeys([...SEAM_OWNING_STORE_FIELDS], () => {
    syncWatches()
  })
  const stop = (): void => {
    if (stopLifecycle !== stop) {
      return
    }
    stopLifecycle = null
    unsubscribeStore()
    for (const hostId of watches.keys()) {
      disposeWatch(hostId)
    }
  }
  stopLifecycle = stop
  const owners = syncWatches()
  for (const hostId of owners.keys()) {
    void probeHost(hostId)
  }
  return stop
}
