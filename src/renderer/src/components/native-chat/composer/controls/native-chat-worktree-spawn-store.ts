import { useCallback, useSyncExternalStore } from 'react'

const worktreeSpawnByScope = new Map<string, boolean>()
const worktreeSpawnBaseBranchByScope = new Map<string, string>()
const listenersByScope = new Map<string, Set<() => void>>()
const baseBranchListenersByScope = new Map<string, Set<() => void>>()

function notifyScopeListeners(map: Map<string, Set<() => void>>, scopeKey: string): void {
  const listeners = map.get(scopeKey)
  if (!listeners) {
    return
  }
  for (const listener of listeners) {
    listener()
  }
}

export function readNativeChatWorktreeSpawn(scopeKey: string): boolean {
  return worktreeSpawnByScope.get(scopeKey) === true
}

export function readNativeChatWorktreeSpawnBaseBranch(scopeKey: string): string | null {
  return worktreeSpawnBaseBranchByScope.get(scopeKey) ?? null
}

export function setNativeChatWorktreeSpawnBaseBranch(
  scopeKey: string,
  baseBranch: string | null
): void {
  const normalized = baseBranch?.trim() || null
  if (readNativeChatWorktreeSpawnBaseBranch(scopeKey) === normalized) {
    return
  }
  if (normalized) {
    worktreeSpawnBaseBranchByScope.set(scopeKey, normalized)
  } else {
    worktreeSpawnBaseBranchByScope.delete(scopeKey)
  }
  notifyScopeListeners(baseBranchListenersByScope, scopeKey)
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
    if (worktreeSpawnBaseBranchByScope.delete(scopeKey)) {
      notifyScopeListeners(baseBranchListenersByScope, scopeKey)
    }
  }
  notifyScopeListeners(listenersByScope, scopeKey)
}

function subscribeScopeMap(
  map: Map<string, Set<() => void>>,
  scopeKey: string,
  listener: () => void
): () => void {
  let set = map.get(scopeKey)
  if (!set) {
    set = new Set()
    map.set(scopeKey, set)
  }
  set.add(listener)
  return () => {
    set.delete(listener)
    if (set.size === 0) {
      map.delete(scopeKey)
    }
  }
}

export function useNativeChatWorktreeSpawn(
  scopeKey: string
): [boolean, (enabled: boolean) => void] {
  const subscribe = useCallback(
    (listener: () => void) => subscribeScopeMap(listenersByScope, scopeKey, listener),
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

export function useNativeChatWorktreeSpawnBaseBranch(
  scopeKey: string
): [string | null, (baseBranch: string | null) => void] {
  const subscribe = useCallback(
    (listener: () => void) => subscribeScopeMap(baseBranchListenersByScope, scopeKey, listener),
    [scopeKey]
  )
  const baseBranch = useSyncExternalStore(
    subscribe,
    () => readNativeChatWorktreeSpawnBaseBranch(scopeKey),
    () => null
  )
  const setBaseBranch = useCallback(
    (next: string | null) => setNativeChatWorktreeSpawnBaseBranch(scopeKey, next),
    [scopeKey]
  )
  return [baseBranch, setBaseBranch]
}

const CARRY_CONTEXT_STORAGE_KEY = 'manta:native-chat:worktree-switch-carry-context'
let carryContextValue: boolean | null = null
const carryContextListeners = new Set<() => void>()

export function readNativeChatWorktreeCarryContext(): boolean {
  if (carryContextValue !== null) {
    return carryContextValue
  }
  try {
    const stored = globalThis.localStorage?.getItem(CARRY_CONTEXT_STORAGE_KEY)
    carryContextValue = stored === '1'
  } catch {
    carryContextValue = false
  }
  return carryContextValue
}

function writeCarryContext(next: boolean): void {
  if (readNativeChatWorktreeCarryContext() === next) {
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
  const enabled = useSyncExternalStore(
    subscribeCarryContext,
    readNativeChatWorktreeCarryContext,
    () => false
  )
  return [enabled, writeCarryContext]
}
