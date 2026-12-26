import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import {
  closeNativeChatSidePanelTerminals,
  retireNativeChatSidePanelTerminalsForClosedChat
} from './native-chat-side-panel-terminal'

const WORKSPACE = 'wt-1'
const OWNER = 'local:session-1'
const OTHER_OWNER = 'local:session-2'
const TAB = 'embedded-terminal-1'
const OTHER_TAB = 'embedded-terminal-other'
const PTY = 'pty-idle'
const OTHER_PTY = 'pty-other'

const running = vi.hoisted(() => ({ ptyIds: new Set<string>() }))

vi.mock('@/components/terminal/tab-lifecycle/pty-running-work-probe', () => ({
  probePtyRunningWork: async (ptyIds: readonly string[]) =>
    ptyIds.map((ptyId) => ({
      ptyId,
      verdict: running.ptyIds.has(ptyId) ? 'live' : 'exited',
      timedOut: false,
      remote: false
    }))
}))

function embeddedTab(id: string, ownerSessionKey: string, ptyId: string): TerminalTab {
  return {
    id,
    ptyId,
    worktreeId: WORKSPACE,
    title: id,
    customTitle: null,
    color: null,
    sortOrder: 0,
    createdAt: 1,
    embeddedIn: 'native-chat-side-panel',
    embeddedOwnerSessionKey: ownerSessionKey
  }
}

function seed(): void {
  useAppStore.setState(useAppStore.getInitialState(), true)
  useAppStore.setState({
    worktreesByRepo: {
      'repo-1': [makeWorktree({ id: WORKSPACE, repoId: 'repo-1', path: '/repo', hostId: 'local' })]
    },
    tabsByWorktree: {
      [WORKSPACE]: [embeddedTab(TAB, OWNER, PTY), embeddedTab(OTHER_TAB, OTHER_OWNER, OTHER_PTY)]
    },
    ptyIdsByTabId: { [TAB]: [PTY], [OTHER_TAB]: [OTHER_PTY] },
    terminalLayoutsByTabId: {
      [TAB]: {
        root: { type: 'leaf', leafId: 'leaf-1' },
        activeLeafId: 'leaf-1',
        expandedLeafId: null,
        ptyIdsByLeafId: { 'leaf-1': PTY }
      },
      [OTHER_TAB]: {
        root: { type: 'leaf', leafId: 'leaf-2' },
        activeLeafId: 'leaf-2',
        expandedLeafId: null,
        ptyIdsByLeafId: { 'leaf-2': OTHER_PTY }
      }
    }
  })
}

async function retireClosedChat(): Promise<void> {
  await retireNativeChatSidePanelTerminalsForClosedChat({
    ownerSessionKey: OWNER,
    ownerTabId: 'closing-chat-tab',
    isSessionStillClosed: () => true
  })
}

beforeEach(() => {
  running.ptyIds.clear()
  seed()
  vi.stubGlobal('window', { api: { pty: { kill: async () => {} } } })
})

afterEach(() => {
  vi.unstubAllGlobals()
  useAppStore.setState(useAppStore.getInitialState(), true)
})

describe('embedded terminal close ownership', () => {
  it('closes only backing owned by the dock session being closed', () => {
    closeNativeChatSidePanelTerminals({
      owner: { ownerSessionKey: OWNER, ownerTabId: 'closing-chat-tab' },
      skipRunningProcessConfirm: true
    })

    const rows = useAppStore.getState().tabsByWorktree[WORKSPACE] ?? []
    expect(rows.some((tab) => tab.id === TAB)).toBe(false)
    expect(rows.some((tab) => tab.id === OTHER_TAB)).toBe(true)
    expect(useAppStore.getState().ptyIdsByTabId[OTHER_TAB]).toEqual([OTHER_PTY])
  })
})

describe('retireNativeChatSidePanelTerminalsForClosedChat', () => {
  it('keeps a PTY with live work and does not touch another session backing', async () => {
    running.ptyIds.add(PTY)

    await retireClosedChat()

    const state = useAppStore.getState()
    expect(state.ptyIdsByTabId[TAB]).toEqual([PTY])
    expect(state.ptyIdsByTabId[OTHER_TAB]).toEqual([OTHER_PTY])
  })

  it('retires only the proven-idle PTY owned by the closed session key', async () => {
    await retireClosedChat()

    const state = useAppStore.getState()
    expect(state.ptyIdsByTabId[TAB]).toEqual([])
    expect(state.tabsByWorktree[WORKSPACE]?.find((tab) => tab.id === TAB)?.ptyId).toBeNull()
    expect(state.terminalLayoutsByTabId[TAB]?.ptyIdsByLeafId).toEqual({})
    expect(state.ptyIdsByTabId[OTHER_TAB]).toEqual([OTHER_PTY])
  })
})
