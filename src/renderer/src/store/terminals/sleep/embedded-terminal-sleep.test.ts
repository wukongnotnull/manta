import { afterEach, expect, it, vi } from 'vitest'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import { createTestStore, seedStore } from '@/store/testing/app-store-test-fixture'
import { makeWorktree } from '../../slices/worktrees/worktree.test-fixture'

const LEAF = '11111111-1111-4111-8111-111111111111'
const TAB = 'embedded-terminal-1'
const PTY = 'pty-1'
const OWNER = 'local:session-1'

function embeddedTab(): TerminalTab {
  return {
    id: TAB,
    ptyId: PTY,
    worktreeId: 'wt-1',
    title: 'Embedded terminal',
    customTitle: null,
    color: null,
    sortOrder: 0,
    createdAt: 1,
    embeddedIn: 'native-chat-side-panel',
    embeddedOwnerSessionKey: OWNER
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('retires an idle embedded PTY while preserving its backing record and scrollback', async () => {
  vi.stubGlobal('window', { api: { pty: { kill: async () => {} } } })
  const store = createTestStore()
  seedStore(store, {
    worktreesByRepo: {
      'repo-1': [makeWorktree({ id: 'wt-1', repoId: 'repo-1', path: '/repo', hostId: 'local' })]
    },
    tabsByWorktree: { 'wt-1': [embeddedTab()] },
    ptyIdsByTabId: { [TAB]: [PTY] },
    terminalLayoutsByTabId: {
      [TAB]: {
        root: { type: 'leaf', leafId: LEAF },
        activeLeafId: LEAF,
        expandedLeafId: null,
        ptyIdsByLeafId: { [LEAF]: PTY },
        buffersByLeafId: { [LEAF]: 'captured-scrollback' }
      }
    },
    localOnlyScrollbackByTabId: { [TAB]: { [LEAF]: 'local-scrollback' } },
    lastKnownRelayPtyIdByTabId: { [TAB]: 'relay-1' },
    pendingReconnectPtyIdByTabId: { [TAB]: 'relay-1' },
    deferredSshSessionIdsByTabId: { [TAB]: 'ssh-session-1' }
  })

  await store.getState().retireIdleEmbeddedTerminalPtys(TAB, [PTY])

  const state = store.getState()
  const tab = state.tabsByWorktree['wt-1']?.find((row) => row.id === TAB)
  expect(tab).toMatchObject({
    id: TAB,
    embeddedIn: 'native-chat-side-panel',
    embeddedOwnerSessionKey: OWNER,
    ptyId: null
  })
  expect(state.ptyIdsByTabId[TAB]).toEqual([])
  expect(state.terminalLayoutsByTabId[TAB]?.ptyIdsByLeafId).toEqual({})
  expect(state.terminalLayoutsByTabId[TAB]?.buffersByLeafId).toEqual({
    [LEAF]: 'captured-scrollback'
  })
  expect(state.localOnlyScrollbackByTabId[TAB]).toEqual({ [LEAF]: 'local-scrollback' })
  expect(state.lastKnownRelayPtyIdByTabId[TAB]).toBeUndefined()
  expect(state.pendingReconnectPtyIdByTabId[TAB]).toBeUndefined()
  expect(state.deferredSshSessionIdsByTabId[TAB]).toBeUndefined()
  expect(state.suppressedPtyExitIds[PTY]).toBe(true)
})
