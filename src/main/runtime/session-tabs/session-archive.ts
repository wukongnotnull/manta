import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getProfileUserDataPath } from '../../orca-profiles/profile-storage-paths'
import { writeFileAtomically } from '../../filesystem/atomic-file-publication'
import {
  archiveIdentity,
  readArchiveRecord,
  type ArchiveRecord,
  type ArchiveReply,
  type ArchiveRequest
} from '../../../shared/agent-session/session-archive'

type State = { entries: ArchiveRecord[]; removed: Record<string, number> }
export class SessionArchive {
  constructor(private readonly file: string) {}
  private read(): State {
    if (!existsSync(this.file)) {
      return { entries: [], removed: {} }
    }
    const raw = JSON.parse(readFileSync(this.file, 'utf8')) as State
    if (!Array.isArray(raw.entries) || !raw.removed) {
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
    writeFileAtomically(this.file, JSON.stringify(state), { mode: 0o600 })
  }
  all(): ArchiveRecord[] {
    return this.read().entries
  }
  forget(predicate: (entry: ArchiveRecord) => boolean) {
    const state = this.read()
    const before = state.entries.length
    state.entries = state.entries.filter((entry) => {
      if (!predicate(entry)) {
        return true
      }
      state.removed[archiveIdentity(entry)] = Math.max(Date.now(), entry.archivedAt)
      return false
    })
    if (state.entries.length !== before) {
      this.write(state)
    }
  }
  run(request: ArchiveRequest): ArchiveReply {
    const state = this.read()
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
        this.forget((v) => archiveIdentity(v) === key)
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
    this.write(state)
    return { applied: true, entries: [saved] }
  }
}
export function hostArchive() {
  return new SessionArchive(join(getProfileUserDataPath(), 'session-archive-v1.json'))
}
