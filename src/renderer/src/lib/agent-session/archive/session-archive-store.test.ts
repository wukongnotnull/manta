// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest'
import {
  listArchivedSessions,
  removeArchivedSession,
  saveArchivedSession,
  type ArchivedSession
} from './session-archive-store'

afterEach(() => localStorage.clear())

test('an older close or undo cannot erase a newer archive or its same-ID twin on another host', () => {
  const original: ArchivedSession = {
    kind: 'chat',
    sessionId: 'conversation-1',
    worktreeId: 'repo::/work',
    workspaceName: 'Work',
    title: 'Notes',
    hostId: 'local',
    pinned: true,
    archivedAt: 10
  }
  const rollback = saveArchivedSession(original)
  saveArchivedSession({ ...original, hostId: 'runtime:remote', archivedAt: 20 })
  saveArchivedSession({ ...original, archivedAt: 30 })
  rollback()
  removeArchivedSession(original)
  expect(listArchivedSessions()).toEqual([
    { ...original, archivedAt: 30 },
    { ...original, hostId: 'runtime:remote', archivedAt: 20 }
  ])
})
