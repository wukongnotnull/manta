import { isStructuredTab } from '../../../../../../shared/agent-session/view/structured-agent-session-tab'
import type { Tab } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'
import { useSyncExternalStore } from 'react'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { appStoreActions } from '@/store/actions'

export type SideChatTab = Tab & {
  contentType: 'agent-session'
  agentSessionAgent: NonNullable<Tab['agentSessionAgent']>
}

export function findSideChatTab(
  tabs: readonly Tab[] | undefined,
  link: NativeChatSideChatLink
): SideChatTab | null {
  const tab = tabs?.find(
    (entry) =>
      isStructuredTab(entry) &&
      entry.entityId === link.sessionId &&
      (entry.executionHostId === undefined || entry.executionHostId === link.executionHostId)
  )
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the isStructuredTab and agentSessionAgent checks above narrow the tab to the side-chat shape.
  return tab && isStructuredTab(tab) && tab.agentSessionAgent ? (tab as SideChatTab) : null
}

/** The fork a chat's side chat lives in. */
export type NativeChatSideChatLink = { sessionId: string; executionHostId: ExecutionHostId }

const STORAGE_KEY = 'manta.nativeChat.sideChats.v1'
// Oldest links drop first; a dropped link only means that chat starts a fresh side chat.
const MAX_LINKS = 200

let links: Map<string, NativeChatSideChatLink> | null = null
const listeners = new Set<() => void>()

function readPersisted(): Map<string, NativeChatSideChatLink> {
  const next = new Map<string, NativeChatSideChatLink>()
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null')
    if (!Array.isArray(saved)) {
      return next
    }
    for (const entry of saved) {
      if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string') {
        continue
      }
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: persisted JSON entries are read defensively field by field below.
      const value = entry[1] as Record<string, unknown> | null
      const sessionId = value?.sessionId
      const executionHostId = value?.executionHostId
      if (
        typeof sessionId === 'string' &&
        typeof executionHostId === 'string' &&
        parseExecutionHostId(executionHostId)
      ) {
        // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: parseExecutionHostId above validates the host id shape.
        next.set(entry[0], { sessionId, executionHostId: executionHostId as ExecutionHostId })
      }
    }
  } catch {
    // Unreadable storage starts with no side chats.
  }
  return next
}

function read(): Map<string, NativeChatSideChatLink> {
  links ??= readPersisted()
  return links
}

function write(next: Map<string, NativeChatSideChatLink>): void {
  links = next
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify([...next]))
  } catch {
    // Storage can be full or unavailable; the link still holds for this window.
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Points a chat at its side chat, or forgets it so the next question starts a fresh one. */
export function setNativeChatSideChatLink(
  sourceSessionId: string,
  link: NativeChatSideChatLink | null
): void {
  const current = read()
  if (!link && !current.has(sourceSessionId)) {
    return
  }
  const next = new Map(current)
  next.delete(sourceSessionId)
  if (link) {
    next.set(sourceSessionId, link)
    while (next.size > MAX_LINKS) {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the loop condition guarantees a key exists.
      next.delete(next.keys().next().value as string)
    }
  }
  write(next)
}

export function useNativeChatSideChatLink(
  sourceSessionId: string | null
): NativeChatSideChatLink | null {
  const current = useSyncExternalStore(subscribe, read, read)
  return sourceSessionId ? (current.get(sourceSessionId) ?? null) : null
}

/** One side question's claim on the side panel: shown at Send, linked once its fork opened. */
export function beginNativeChatSideChatPanelPlacement(
  sourceSessionId: string,
  dockSessionKey: string | null
): {
  settle: (chat: NativeChatSideChatLink | undefined) => void
} {
  if (dockSessionKey) {
    appStoreActions.openChatDockKind(dockSessionKey, 'side-chat')
  }
  return {
    settle: (chat) => {
      if (chat) {
        setNativeChatSideChatLink(sourceSessionId, chat)
      }
    }
  }
}
