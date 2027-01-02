import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { SessionArchive } from './session-archive'

test('a stale device cannot resurrect a restored session or remove its newer archive', async () => {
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
    await first.run({ action: 'import', entry: old })
    await first.run({ action: 'remove', entry: old })
    const second = new SessionArchive(file)
    await second.run({ action: 'import', entry: old })
    expect(await second.all()).toEqual([])
    const [reply] = await Promise.all([
      second.run({ action: 'save', entry: { ...old, title: 'Later' } }),
      first.run({ action: 'import', entry: { ...old, sessionId: 'conversation-2' } })
    ])
    const saved = reply.entries[0]
    await first.run({ action: 'remove', entry: old })
    expect(await first.all()).toEqual([saved, { ...old, sessionId: 'conversation-2' }])
    expect(saved.title).toBe('Later')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
