import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getProfileUserDataPath } from '../../orca-profiles/profile-storage-paths'
import { writeOwnerOnlyFileDurable } from '../../filesystem/owner-only-durable-file-write'
import { runKeyedSerializedOperation } from '../../../shared/concurrency/keyed-serialized-operations'
import { isDefinitiveAbsence } from '../../../shared/errors/definitive-filesystem-absence'
import {
  archiveIdentity,
  readArchiveRecord,
  type ArchiveRecord,
  type ArchiveReply,
  type ArchiveRequest
} from '../../../shared/agent-session/session-archive'

type State = { entries: ArchiveRecord[]; removed: Record<string, number> }
const queues = new Map<string, Promise<void>>()

function isArchiveFile(value: unknown): value is { entries: unknown[]; removed: State['removed'] } {
  return (
    !!value &&
    typeof value === 'object' &&
    'entries' in value &&
    Array.isArray(value.entries) &&
    'removed' in value &&
    !!value.removed &&
    typeof value.removed === 'object' &&
    !Array.isArray(value.removed) &&
    Object.values(value.removed).every(Number.isSafeInteger)
  )
}

export class SessionArchive {
  constructor(private readonly file: string) {}
  private async read(): Promise<State> {
    let text: string
    try {
      text = await readFile(this.file, 'utf8')
    } catch (error) {
      if (isDefinitiveAbsence(error)) {
        return { entries: [], removed: {} }
      }
      throw error
    }
    const raw: unknown = JSON.parse(text)
    if (!isArchiveFile(raw)) {
      throw new Error('Unreadable archive')
    }
    return {
      entries: raw.entries.map((v) => {
        const entry = readArchiveRecord(v)
        if (!entry) {
          throw new Error('Invalid archived session')
        }
        return entry
      }),
      removed: raw.removed
    }
  }
  private write(state: State) {
    return writeOwnerOnlyFileDurable(this.file, JSON.stringify(state))
  }
  private withState<T>(operation: (state: State) => Promise<T> | T): Promise<T> {
    return runKeyedSerializedOperation(queues, this.file, async () => operation(await this.read()))
  }
  all(): Promise<ArchiveRecord[]> {
    return this.withState((state) => state.entries)
  }
  forget(predicate: (entry: ArchiveRecord) => boolean) {
    return this.withState((state) => this.remove(state, predicate))
  }
  private async remove(state: State, predicate: (entry: ArchiveRecord) => boolean) {
    const before = state.entries.length
    state.entries = state.entries.filter((entry) => {
      if (!predicate(entry)) {
        return true
      }
      state.removed[archiveIdentity(entry)] = Math.max(Date.now(), entry.archivedAt)
      return false
    })
    if (state.entries.length !== before) {
      await this.write(state)
    }
  }
  run(request: ArchiveRequest): Promise<ArchiveReply> {
    return this.withState((state) => this.apply(state, request))
  }
  private async apply(state: State, request: ArchiveRequest): Promise<ArchiveReply> {
    if (request.action === 'list') {
      const offset = request.offset ?? 0
      const entries: ArchiveRecord[] = []
      let size = 0
      for (const record of state.entries.slice(offset)) {
        const length = JSON.stringify(record).length
        if (entries.length && size + length > 128000) {
          break
        }
        size += length
        entries.push(record)
      }
      return { entries, more: offset + entries.length < state.entries.length }
    }
    const { entry, action } = request
    const key = archiveIdentity(entry)
    const current = state.entries.find((v) => archiveIdentity(v) === key)
    const matches = current?.archivedAt === entry.archivedAt
    if (action === 'current') {
      return { applied: matches, entries: current ? [current] : [] }
    }
    if (action === 'remove') {
      if (matches) {
        await this.remove(state, (v) => archiveIdentity(v) === key)
      }
      return { applied: matches, entries: [] }
    }
    if (
      action === 'import' &&
      Math.max(state.removed[key] ?? 0, current?.archivedAt ?? 0) >= entry.archivedAt
    ) {
      return { applied: false, entries: current ? [current] : [] }
    }
    const saved = {
      ...entry,
      archivedAt:
        action === 'save'
          ? Math.max(Date.now(), (current?.archivedAt ?? 0) + 1, (state.removed[key] ?? 0) + 1)
          : entry.archivedAt
    }
    state.entries = [saved, ...state.entries.filter((v) => archiveIdentity(v) !== key)].sort(
      (a, b) => b.archivedAt - a.archivedAt
    )
    delete state.removed[key]
    await this.write(state)
    return { applied: true, entries: [saved] }
  }
}
export function hostArchive() {
  return new SessionArchive(join(getProfileUserDataPath(), 'session-archive-v1.json'))
}
