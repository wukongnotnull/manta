import { createSideChatQuestion } from './side-chat-question'
import { createContext, useMemo, useLayoutEffect, useSyncExternalStore } from 'react'
import type { NativeChatSideChat } from '../../messages/actions/use-native-chat-side-chat'

/** The chat whose side panel this is, and how it starts a side chat. */
export type NativeChatSideChatSource = {
  question: ReturnType<typeof createSideChatQuestion>
  sessionId: string
  worktreeId: string | null
  /** Undefined where this chat can't fork. */
  sideChat: NativeChatSideChat | undefined
}

type ReportedSource = Omit<NativeChatSideChatSource, 'worktreeId'>

export const NativeChatSideChatSourceContext = createContext<NativeChatSideChatSource | null>(null)

/** True inside a side chat drawn in its source's side panel; it gets no side panel of its own. */
export const NativeChatEmbeddedSideChatContext = createContext(false)

// Keyed by chat tab: the pane's fork reports here, and that pane's side panel reads it.
const sourcesByTab = new Map<string, ReportedSource>()
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useReportNativeChatSideChatSource(
  tabId: string,
  sessionId: string,
  sideChat: NativeChatSideChat | undefined
): void {
  const owner = useMemo(
    () => ({ tabId, sessionId, question: createSideChatQuestion() }),
    [sessionId, tabId]
  )
  useLayoutEffect(() => {
    const { tabId, sessionId, question } = owner
    const source = { sessionId, sideChat, question }
    sourcesByTab.set(tabId, source)
    notify()
    return () => {
      if (sourcesByTab.get(tabId) === source) {
        sourcesByTab.delete(tabId)
        notify()
      }
    }
  }, [owner, sideChat])
}

export function useNativeChatSideChatSourceForTab(tabId: string | null): ReportedSource | null {
  return useSyncExternalStore(subscribe, () => (tabId ? (sourcesByTab.get(tabId) ?? null) : null))
}
