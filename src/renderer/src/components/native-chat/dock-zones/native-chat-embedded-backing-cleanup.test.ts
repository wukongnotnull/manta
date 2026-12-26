import { describe, expect, it } from 'vitest'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import { createTestStore } from '@/store/testing/app-store-test-fixture'
import type { ChatDockLayout } from './chat-dock-layout-state'
import {
  orphanedNativeChatEmbeddedBacking,
  persistedNativeChatEmbeddedOwnerSessions
} from './native-chat-embedded-backing-cleanup'
import { parseEmbeddedOwnerSessionKey } from '../../../../../shared/native-chat/embedded-owner-session-key'

const OWNER = 'local:session-1'
const OTHER_OWNER = 'local:session-2'

function terminal(id: string, owner: Partial<TerminalTab>): TerminalTab {
  return {
    id,
    ptyId: null,
    worktreeId: 'wt',
    title: id,
    customTitle: null,
    color: null,
    sortOrder: 0,
    createdAt: 1,
    embeddedIn: 'native-chat-side-panel',
    ...owner
  }
}

function browser(id: string, owner: Partial<BrowserWorkspace>): BrowserWorkspace {
  return {
    id,
    worktreeId: 'wt',
    url: 'https://example.com/',
    title: id,
    loading: false,
    faviconUrl: null,
    canGoBack: false,
    canGoForward: false,
    loadError: null,
    createdAt: 1,
    embeddedIn: 'native-chat-side-panel',
    ...owner
  }
}

function dockLayout(kinds: readonly ('terminal' | 'browser')[]): ChatDockLayout {
  return {
    zones: {
      side: {
        tabs: kinds.map((kind) => ({ id: kind, kind })),
        activeTabId: kinds.at(-1) ?? null
      }
    },
    sizes: {},
    expandedZone: null,
    visible: true,
    launcherSummoned: false
  }
}

describe('orphanedNativeChatEmbeddedBacking', () => {
  it('deletes a session dock layout through the store action', () => {
    const store = createTestStore()
    store.getState().openChatDockKind(OWNER, 'terminal')
    expect(store.getState().chatDockLayoutBySessionId[OWNER]?.zones.side?.tabs).toHaveLength(1)

    store.getState().deleteChatDockLayout(OWNER)

    expect(store.getState().chatDockLayoutBySessionId).toEqual({})
  })

  it('orphans only durable backing whose owner deletion is authoritative', () => {
    const state = {
      chatDockLayoutBySessionId: {
        [OWNER]: dockLayout(['terminal']),
        [OTHER_OWNER]: dockLayout(['terminal', 'browser'])
      },
      tabsByWorktree: {
        wt: [
          terminal('kept-terminal', { embeddedOwnerSessionKey: OWNER }),
          terminal('unreferenced-terminal', {
            embeddedOwnerSessionKey: 'local:session-without-terminal'
          }),
          terminal('orphan-no-layout-terminal', { embeddedOwnerSessionKey: 'local:deleted' }),
          terminal('other-owner-terminal', { embeddedOwnerSessionKey: OTHER_OWNER }),
          terminal('draft-terminal', {
            embeddedOwnerSessionKey: 'new-session',
            embeddedOwnerTabId: 'draft-tab'
          }),
          terminal('unowned-terminal', {})
        ]
      },
      browserTabsByWorktree: {
        wt: [
          browser('unreferenced-browser', { embeddedOwnerSessionKey: OWNER }),
          browser('orphan-browser', { embeddedOwnerSessionKey: 'local:deleted' }),
          browser('other-owner-browser', { embeddedOwnerSessionKey: OTHER_OWNER }),
          browser('draft-browser', {
            embeddedOwnerSessionKey: 'new-session',
            embeddedOwnerTabId: 'draft-tab'
          }),
          browser('unowned-browser', {})
        ]
      }
    }
    const orphans = orphanedNativeChatEmbeddedBacking(state, new Set(['local:deleted']))

    expect(orphans.terminalTabIds).toEqual(['orphan-no-layout-terminal'])
    expect(orphans.browserWorkspaceIds).toEqual(['orphan-browser'])
  })

  it('collects durable owner sessions from layouts and backing without draft rows', () => {
    const owners = persistedNativeChatEmbeddedOwnerSessions({
      chatDockLayoutBySessionId: {
        [OWNER]: dockLayout(['terminal']),
        'runtime:wsl%3Aubuntu:session-remote': dockLayout([]),
        'new-session': dockLayout(['terminal'])
      },
      tabsByWorktree: {
        wt: [
          terminal('terminal', { embeddedOwnerSessionKey: OTHER_OWNER }),
          terminal('draft', {
            embeddedOwnerSessionKey: 'new-session',
            embeddedOwnerTabId: 'draft-tab'
          })
        ]
      },
      browserTabsByWorktree: {
        wt: [browser('browser', { embeddedOwnerSessionKey: 'ssh:target%40host:session-ssh' })]
      }
    })

    expect([...owners.keys()].sort()).toEqual([
      'local',
      'runtime:wsl%3Aubuntu',
      'ssh:target%40host'
    ])
    expect(owners.get('local')).toEqual(
      new Map([
        ['session-1', OWNER],
        ['session-2', OTHER_OWNER]
      ])
    )
    expect(owners.get('runtime:wsl%3Aubuntu')).toEqual(
      new Map([['session-remote', 'runtime:wsl%3Aubuntu:session-remote']])
    )
    expect(owners.get('ssh:target%40host')).toEqual(
      new Map([['session-ssh', 'ssh:target%40host:session-ssh']])
    )
  })

  it('parses host-qualified owner keys without splitting encoded remote hosts', () => {
    expect(parseEmbeddedOwnerSessionKey(OWNER)).toEqual({
      hostId: 'local',
      sessionId: 'session-1',
      sessionKey: OWNER
    })
    expect(parseEmbeddedOwnerSessionKey('runtime:wsl%3Aubuntu:session-remote')).toEqual({
      hostId: 'runtime:wsl%3Aubuntu',
      sessionId: 'session-remote',
      sessionKey: 'runtime:wsl%3Aubuntu:session-remote'
    })
    expect(parseEmbeddedOwnerSessionKey('ssh:target%40host:session-ssh')).toEqual({
      hostId: 'ssh:target%40host',
      sessionId: 'session-ssh',
      sessionKey: 'ssh:target%40host:session-ssh'
    })
    expect(parseEmbeddedOwnerSessionKey('new-session')).toBeNull()
    expect(parseEmbeddedOwnerSessionKey('runtime:no-delimiter')).toBeNull()
    expect(parseEmbeddedOwnerSessionKey('local:not a session id')).toBeNull()
  })
})
