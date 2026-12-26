import { tmpdir } from 'node:os'
import { afterEach, expect, it, vi } from 'vitest'
import {
  closeMoveTestStores,
  LEFT,
  newDataFile,
  openStore,
  WT
} from '../../terminal-topology/testing/terminal-leaf-move-fixture'

vi.mock('electron', () => ({
  app: {
    getPath: () => tmpdir(),
    getName: () => 'orca-test',
    getVersion: () => '0.0.0-test',
    isPackaged: false,
    on: () => {},
    whenReady: () => Promise.resolve()
  },
  safeStorage: {
    isEncryptionAvailable: () => false,
    encryptString: (value: string) => Buffer.from(value),
    decryptString: (value: Buffer) => value.toString()
  },
  ipcMain: { on: () => {}, handle: () => {} },
  BrowserWindow: { getAllWindows: () => [] }
}))

afterEach(closeMoveTestStores)

const EMBEDDED_TAB = 'embedded-terminal'

// A row main wrote here reloads without its embedded marker, so a restart shows it as a visible tab.
it('accepts a chat-dock backing spawn without writing a layout row for it', async () => {
  const dataFile = newDataFile()
  const store = openStore(dataFile)

  const bound = await store.persistPtyBinding({
    worktreeId: WT,
    tabId: EMBEDDED_TAB,
    leafId: LEFT,
    ptyId: 'pty-embedded',
    incarnationId: 'inc-embedded',
    startupCwd: '/tmp/move-worktree',
    embeddedBacking: true
  })

  expect(bound).toBe(true)
  store.flush()
  for (const session of [store.getWorkspaceSession(), openStore(dataFile).getWorkspaceSession()]) {
    expect(session.tabsByWorktree[WT] ?? []).toEqual([])
    expect(session.terminalLayoutsByTabId[EMBEDDED_TAB]).toBeUndefined()
    expect(session.terminalPtyIncarnationsByPaneKey?.[`${EMBEDDED_TAB}:${LEFT}`]).toBeUndefined()
    expect(session.activeTabIdByWorktree?.[WT]).toBeUndefined()
  }
})
