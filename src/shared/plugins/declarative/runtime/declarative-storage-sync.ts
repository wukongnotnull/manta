import {
  applyStorageValue,
  watchPersistedAtoms,
  watchStorageAtoms,
  type OrcaPersistedEntry
} from './declarative-atoms'
import { createPersistQueue } from './declarative-persist-queue'
import type { OrcaBridge, OrcaDisposable } from './declarative-runtime-types'

/**
 * `persist: 'storage'` atoms: loaded from the plugin's storage when created, written back under
 * their key, and re-read when the worker (or another panel) changes that key. Values are stored
 * as they are, without a version, so the worker reads `storage.get(key)` directly.
 */
export function createDeclarativeStorageSync(options: {
  bridge: OrcaBridge | null
  report: (error: unknown) => void
  /** Local edits that still wait to be written. */
  queue: Pick<ReturnType<typeof createPersistQueue>, 'holds' | 'drop'>
}): {
  /** Persist entries that are not storage atoms, after writing those that are. */
  write(entries: OrcaPersistedEntry[]): OrcaPersistedEntry[]
  /** Resolves once atoms created so far have their stored values. */
  loaded(): Promise<void>
  dispose(): void
} {
  const storage = options.bridge?.storage
  const host = options.bridge?.host
  let disposed = false
  const session = {
    async get(key: string) {
      if (!host) {
        throw new Error('Session storage unavailable')
      }
      const result = await host.call('tabs.state.get', { key })
      if (!result || typeof result !== 'object' || !('value' in result)) {
        throw new Error('Invalid session state')
      }
      return result.value
    },
    async set(key: string, value: unknown) {
      if (!host) {
        throw new Error('Session storage unavailable')
      }
      await host.call('tabs.state.set', { key, value })
    }
  }
  const loads = new Set<Promise<void>>()
  // A local write wins over a read still in flight from before it.
  const writtenSince = new Map<string, number>()
  let generation = 0

  function load(key: string, first: boolean, scope: 'session' | 'storage' = 'storage'): void {
    const source = scope === 'session' ? session : storage
    if (!source) {
      return
    }
    const startedAt = generation
    const task = source
      .get(key)
      .then((value) => {
        if (disposed || (writtenSince.get(key) ?? -1) >= startedAt) {
          return
        }
        // Why: a refresh landing before a queued edit is written would replace the value that
        // write then saves. A first load still wins over an early edit, and that edit is dropped
        // so its flush cannot write the stored value back over a newer write.
        if (first) {
          options.queue.drop(key)
        } else if (options.queue.holds(key)) {
          return
        }
        applyStorageValue(key, value ?? undefined, scope)
      })
      .catch(options.report)
      .finally(() => loads.delete(task))
    loads.add(task)
  }

  watchStorageAtoms((key, scope) => {
    generation += 1
    load(key, true, scope)
  })
  const subscription: OrcaDisposable | undefined = storage?.onDidChange(({ key }) => {
    generation += 1
    load(key, false)
  })

  return {
    write(entries) {
      const rest: OrcaPersistedEntry[] = []
      for (const entry of entries) {
        if (entry.scope !== 'storage' && entry.scope !== 'session') {
          rest.push(entry)
          continue
        }
        generation += 1
        writtenSince.set(entry.key, generation)
        const destination = entry.scope === 'session' ? session : storage
        void destination?.set(entry.key, entry.value).catch(options.report)
      }
      return rest
    },
    loaded: async () => {
      await Promise.all(loads)
    },
    dispose() {
      disposed = true
      watchStorageAtoms(null)
      subscription?.dispose()
    }
  }
}

/** Persisted atoms that change: `storage` ones go to the plugin's storage, the rest to Orca. */
export function createDeclarativePersistence(options: {
  bridge: OrcaBridge | null
  report: (error: unknown) => void
  post: (entries: OrcaPersistedEntry[]) => void
}): { flush: () => void; loaded: () => Promise<void>; dispose: () => void } {
  const queue = createPersistQueue({
    report: options.report,
    post: (all) => {
      const entries = storageSync.write(all)
      if (entries.length > 0) {
        options.post(entries)
      }
    }
  })
  const storageSync = createDeclarativeStorageSync({ ...options, queue })
  watchPersistedAtoms(queue.add)
  return {
    flush: queue.flush,
    loaded: storageSync.loaded,
    dispose() {
      watchPersistedAtoms(null)
      storageSync.dispose()
    }
  }
}
