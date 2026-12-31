import { afterEach, describe, expect, it, vi } from 'vitest'
import { atom, read, set, update } from './declarative-atoms'
import type { OrcaBridge } from './declarative-runtime-types'
import { createDeclarativePersistence } from './declarative-storage-sync'

function storageBridge() {
  const reads: ((value: unknown) => void)[] = []
  const saved: [string, unknown][] = []
  let notify: (change: { key: string }) => void = () => {}
  const bridge: OrcaBridge = {
    storage: {
      get: () => new Promise((resolve) => reads.push(resolve)),
      set: async (key, value) => {
        saved.push([key, value])
      },
      delete: async () => {},
      keys: async () => [],
      onDidChange: (handler) => {
        notify = handler
        return { dispose: () => {} }
      }
    }
  }
  return {
    bridge,
    saved,
    workerChanged: (key: string) => notify({ key }),
    resolveReads: (value: unknown) => reads.splice(0).forEach((resolve) => resolve(value))
  }
}

let dispose = (): void => {}
afterEach(() => dispose())

function setup() {
  const storage = storageBridge()
  const report = vi.fn()
  const persistence = createDeclarativePersistence({
    bridge: storage.bridge,
    report,
    post: () => {}
  })
  dispose = persistence.dispose
  return { storage, report, persistence }
}

describe('storage atom refresh', () => {
  it('keeps a queued edit over refreshes that start before or after it', async () => {
    const { storage, persistence } = setup()
    const notes = atom('notes', 'initial', { persist: 'storage' })
    storage.resolveReads('stored')
    await persistence.loaded()

    storage.workerChanged('notes')
    set(notes, 'mine')
    storage.workerChanged('notes')
    storage.resolveReads('worker')
    await persistence.loaded()
    expect(read(notes)).toBe('mine')

    persistence.flush()
    expect(storage.saved).toEqual([['notes', 'mine']])
    storage.workerChanged('notes')
    storage.resolveReads('worker again')
    await persistence.loaded()
    expect(read(notes)).toBe('worker again')
  })

  it('applies refreshes again after an edit rejected as invalid JSON', async () => {
    const { storage, report, persistence } = setup()
    const drafts = atom<unknown>('drafts', 'initial', { persist: 'storage' })
    storage.resolveReads('stored')
    await persistence.loaded()

    set(drafts, () => {})
    persistence.flush()
    expect(report).toHaveBeenCalledOnce()
    storage.workerChanged('drafts')
    storage.resolveReads('worker')
    await persistence.loaded()
    expect(read(drafts)).toBe('worker')
  })

  it('keeps the stored value and later refreshes when an atom is edited before its first load', async () => {
    const { storage, persistence } = setup()
    const todos = atom<string[]>('todos', [], { persist: 'storage' })
    update(todos, (list) => [...list, 'welcome'])
    storage.resolveReads(['a'])
    await persistence.loaded()
    expect(read(todos)).toEqual(['a'])

    storage.workerChanged('todos')
    storage.resolveReads(['a', 'from worker'])
    await persistence.loaded()
    expect(read(todos)).toEqual(['a', 'from worker'])
    persistence.flush()
    expect(storage.saved).toEqual([])
  })
})

it('keeps a session atom separate from extension storage under the same key', async () => {
  const storage = storageBridge()
  let session: unknown = 'session draft'
  storage.bridge.host = {
    async call(method, params) {
      if (method === 'tabs.state.get') {
        return { value: session }
      }
      if (
        method === 'tabs.state.set' &&
        params &&
        typeof params === 'object' &&
        'value' in params
      ) {
        session = params.value
        return { ok: true }
      }
      throw new Error('Unexpected session operation')
    }
  }
  const persistence = createDeclarativePersistence({
    bridge: storage.bridge,
    report: (error) => {
      throw error
    },
    post: () => {
      throw new Error('Session state reached shared persistence')
    }
  })
  dispose = persistence.dispose
  const draft = atom('session-draft', '', { persist: 'session' })
  storage.resolveReads('unrelated')
  await persistence.loaded()
  expect(read(draft)).toBe('session draft')
  storage.workerChanged('session-draft')
  storage.resolveReads('shared draft')
  await persistence.loaded()
  expect(read(draft)).toBe('session draft')
  set(draft, 'updated')
  persistence.flush()
  expect(session).toBe('updated')
  expect(storage.saved).toEqual([])
})
