import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { extensionTabStorage, deleteExtensionTabSession } from './extension-tab-storage'

it('keeps the previous tab snapshot on quota rejection and erases only the deleted session', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'manta-tabs-'))
  try {
    const request = {
      dataDir,
      extensionKey: 'test.tools',
      sessionKey: 'local:a',
      worktreeId: 'A',
      tabId: 'json',
      params: { key: 'draft' },
      method: 'tabs.state.get'
    }
    const store = (sessionKey: string, value: string) =>
      extensionTabStorage({
        ...request,
        sessionKey,
        method: 'tabs.state.set',
        params: { key: 'draft', value }
      })
    expect(store('local:a', 'alpha')).toEqual({ ok: true, value: { ok: true } })
    expect(store('local:b', 'beta')).toEqual({ ok: true, value: { ok: true } })
    expect(store('local:a', '测'.repeat(12000))).toMatchObject({ ok: false, code: 'too_large' })
    expect(extensionTabStorage(request)).toEqual({ ok: true, value: { value: 'alpha' } })
    for (const other of [
      { tabId: 'other' },
      { worktreeId: 'B' },
      { executionHostId: 'remote:other' },
      { sessionKey: 'remote:a' },
      { extensionKey: 'test.other' }
    ]) {
      expect(extensionTabStorage({ ...request, ...other })).toEqual({
        ok: true,
        value: { value: null }
      })
    }
    deleteExtensionTabSession(dataDir, 'local:a')
    expect(extensionTabStorage(request)).toEqual({ ok: true, value: { value: null } })
    expect(extensionTabStorage({ ...request, sessionKey: 'local:b' })).toEqual({
      ok: true,
      value: { value: 'beta' }
    })
  } finally {
    rmSync(dataDir, { recursive: true, force: true })
  }
})
