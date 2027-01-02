import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { SessionArchive } from './session-archive'

test('a stale device cannot resurrect a restored session or remove its newer archive', () => {
  const dir = mkdtempSync(join(tmpdir(), 'manta-session-archive-'))
  try {
    const file = join(dir, 'archive.json')
    const first = new SessionArchive(file)
    const old = {
      kind: 'chat' as const,
      worktreeId: 'repo::/work',
      sessionId: 'conversation-1',
      title: 'Notes',
      workspaceName: 'Work',
      archivedAt: 42,
      pinned: false
    }
    first.run({ action: 'import', entry: old })
    first.run({ action: 'remove', entry: old })
    const second = new SessionArchive(file)
    second.run({ action: 'import', entry: old })
    expect(second.all()).toEqual([])
    const saved = second.run({ action: 'save', entry: { ...old, title: 'Later' } }).entries[0]
    first.run({ action: 'remove', entry: old })
    expect(first.all()).toEqual([saved])
    expect(saved.title).toBe('Later')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
