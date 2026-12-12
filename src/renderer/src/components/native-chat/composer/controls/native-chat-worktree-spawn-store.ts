import { useCallback, useSyncExternalStore } from 'react'

const worktreeSpawnByScope = new Map<string, boolean>()
const listenersByScope = new Map<string, Set<() => void>>()

export function readNativeChatWorktreeSpawn(scopeKey: string): boolean {
  return worktreeSpawnByScope.get(scopeKey) === true
}

export function setNativeChatWorktreeSpawn(scopeKey: string, enabled: boolean): void {
  const previous = readNativeChatWorktreeSpawn(scopeKey)
  if (previous === enabled) {
    return
  }
  if (enabled) {
    worktreeSpawnByScope.set(scopeKey, true)
  } else {
    worktreeSpawnByScope.delete(scopeKey)
  }
  const listeners = listenersByScope.get(scopeKey)
  if (listeners) {
    for (const listener of listeners) {
      listener()
    }
  }
}

function subscribeWorktreeSpawn(scopeKey: string, listener: () => void): () => void {
  let set = listenersByScope.get(scopeKey)
  if (!set) {
    set = new Set()
    listenersByScope.set(scopeKey, set)
  }
  set.add(listener)
  return () => {
    set.delete(listener)
    if (set.size === 0) {
      listenersByScope.delete(scopeKey)
    }
  }
}

export function useNativeChatWorktreeSpawn(
  scopeKey: string
): [boolean, (enabled: boolean) => void] {
  const subscribe = useCallback(
    (listener: () => void) => subscribeWorktreeSpawn(scopeKey, listener),
    [scopeKey]
  )
  const enabled = useSyncExternalStore(
    subscribe,
    () => readNativeChatWorktreeSpawn(scopeKey),
    () => false
  )
  const setEnabled = useCallback(
    (next: boolean) => setNativeChatWorktreeSpawn(scopeKey, next),
    [scopeKey]
  )
  return [enabled, setEnabled]
}

const CARRY_CONTEXT_STORAGE_KEY = 'manta:native-chat:worktree-switch-carry-context'
let carryContextValue: boolean | null = null
const carryContextListeners = new Set<() => void>()

function readCarryContext(): boolean {
  if (carryContextValue !== null) {
    return carryContextValue
  }
  try {
    const stored = globalThis.localStorage?.getItem(CARRY_CONTEXT_STORAGE_KEY)
    carryContextValue = stored === null ? true : stored !== '0'
  } catch {
    carryContextValue = true
  }
  return carryContextValue
}

function writeCarryContext(next: boolean): void {
  if (readCarryContext() === next) {
    return
  }
  carryContextValue = next
  try {
    globalThis.localStorage?.setItem(CARRY_CONTEXT_STORAGE_KEY, next ? '1' : '0')
  } catch {
    // Ephemeral contexts fall back to in-memory state.
  }
  for (const listener of carryContextListeners) {
    listener()
  }
}

function subscribeCarryContext(listener: () => void): () => void {
  carryContextListeners.add(listener)
  return () => {
    carryContextListeners.delete(listener)
  }
}

export function useNativeChatWorktreeCarryContext(): [boolean, (enabled: boolean) => void] {
  const enabled = useSyncExternalStore(subscribeCarryContext, readCarryContext, () => true)
  return [enabled, writeCarryContext]
}
