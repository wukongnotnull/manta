import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { extensionTabStorage, deleteExtensionTabSession } from './extension-tab-storage'

it('keeps the previous tab snapshot on quota rejection and erases only the deleted session', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'manta-tabs-'))
  try {
    const request = {
      dataDir,
      extensionKey: 'test.tools',
      sessionKey: 'local:a',
      worktreeId: 'A',
      tabId: 'json',
      params: { key: 'draft' },
      method: 'tabs.state.get' as const
    }
    const store = (sessionKey: string, value: string) =>
      extensionTabStorage({
        ...request,
        sessionKey,
        method: 'tabs.state.set',
        params: { key: 'draft', value }
      })
    expect(await store('local:a', 'alpha')).toEqual({ ok: true, value: { ok: true } })
    expect(await store('local:b', 'beta')).toEqual({ ok: true, value: { ok: true } })
    expect(await store('local:a', '测'.repeat(12000))).toMatchObject({
      ok: false,
      code: 'too_large'
    })
    expect(await extensionTabStorage(request)).toEqual({ ok: true, value: { value: 'alpha' } })
    for (const other of [
      { tabId: 'other' },
      { worktreeId: 'B' },
      { executionHostId: 'remote:other' },
      { sessionKey: 'remote:a' },
      { extensionKey: 'test.other' }
    ]) {
      expect(await extensionTabStorage({ ...request, ...other })).toEqual({
        ok: true,
        value: { value: null }
      })
    }
    await deleteExtensionTabSession(dataDir, 'local:a')
    expect(await extensionTabStorage(request)).toEqual({ ok: true, value: { value: null } })
    expect(await extensionTabStorage({ ...request, sessionKey: 'local:b' })).toEqual({
      ok: true,
      value: { value: 'beta' }
    })
  } finally {
    rmSync(dataDir, { recursive: true, force: true })
  }
})
