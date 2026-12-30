import { useSyncExternalStore } from 'react'
import {
  withHandoffContextBlock,
  type HandoffContextBlock
} from '../../../../../../shared/native-chat/transcript/handoff-context-block'

export type NativeChatHandoffContextEntry = HandoffContextBlock & {
  readonly id: string
}

const MAX_SCOPES = 30

const contexts = new Map<string, NativeChatHandoffContextEntry>()
const listeners = new Map<string, Set<() => void>>()
const custody = new Map<string, number>()
let sequence = 0

function bumpCustody(scopeKey: string): void {
  custody.set(scopeKey, (custody.get(scopeKey) ?? 0) + 1)
}

function notify(scopeKey: string): void {
  for (const listener of listeners.get(scopeKey) ?? []) {
    listener()
  }
}

export function createNativeChatHandoffContext(
  block: HandoffContextBlock
): NativeChatHandoffContextEntry {
  sequence += 1
  return {
    id: `${Date.now().toString(36)}-${sequence}`,
    sourceName: block.sourceName,
    messageCount: block.messageCount,
    excerpt: block.excerpt
  }
}

export function readNativeChatHandoffContext(
  scopeKey: string
): NativeChatHandoffContextEntry | null {
  return contexts.get(scopeKey) ?? null
}

export function nativeChatHandoffContextCustody(scopeKey: string): number {
  return custody.get(scopeKey) ?? 0
}

export function setNativeChatHandoffContext(
  scopeKey: string,
  entry: NativeChatHandoffContextEntry
): void {
  bumpCustody(scopeKey)
  contexts.delete(scopeKey)
  contexts.set(scopeKey, entry)
  const evicted: string[] = []
  while (contexts.size > MAX_SCOPES) {
    const oldest = contexts.keys().next().value
    if (oldest === undefined) {
      break
    }
    contexts.delete(oldest)
    evicted.push(oldest)
  }
  notify(scopeKey)
  for (const key of evicted) {
    notify(key)
  }
}

export function clearNativeChatHandoffContext(scopeKey: string, id?: string): boolean {
  const current = contexts.get(scopeKey)
  if (!current || (id !== undefined && current.id !== id)) {
    return false
  }
  bumpCustody(scopeKey)
  contexts.delete(scopeKey)
  notify(scopeKey)
  return true
}

export function restoreNativeChatHandoffContext(
  scopeKey: string,
  entry: NativeChatHandoffContextEntry,
  takenAt: number
): boolean {
  if (nativeChatHandoffContextCustody(scopeKey) !== takenAt) {
    return false
  }
  setNativeChatHandoffContext(scopeKey, entry)
  return true
}

export function moveNativeChatHandoffContext(sourceScope: string, targetScope: string): void {
  if (sourceScope === targetScope) {
    return
  }
  const existing = readNativeChatHandoffContext(sourceScope)
  if (!existing) {
    return
  }
  clearNativeChatHandoffContext(sourceScope, existing.id)
  if (!readNativeChatHandoffContext(targetScope)) {
    setNativeChatHandoffContext(targetScope, existing)
  }
}

function subscribe(scopeKey: string, listener: () => void): () => void {
  let set = listeners.get(scopeKey)
  if (!set) {
    set = new Set()
    listeners.set(scopeKey, set)
  }
  set.add(listener)
  return () => {
    set.delete(listener)
    if (set.size === 0) {
      listeners.delete(scopeKey)
    }
  }
}

export function useNativeChatHandoffContext(
  scopeKey: string
): NativeChatHandoffContextEntry | null {
  return useSyncExternalStore(
    (listener) => subscribe(scopeKey, listener),
    () => readNativeChatHandoffContext(scopeKey),
    () => null
  )
}

export function captureNativeChatHandoffForSend(scopeKey: string): {
  apply: (text: string) => string
  consume: () => void
  restore: () => void
} | null {
  const entry = readNativeChatHandoffContext(scopeKey)
  if (!entry) {
    return null
  }
  let takenAt: number | undefined
  return {
    apply: (text) => withHandoffContextBlock(text, entry),
    consume: () => {
      if (clearNativeChatHandoffContext(scopeKey, entry.id)) {
        takenAt = nativeChatHandoffContextCustody(scopeKey)
      }
    },
    restore: () => {
      if (takenAt !== undefined) {
        restoreNativeChatHandoffContext(scopeKey, entry, takenAt)
      }
    }
  }
}
