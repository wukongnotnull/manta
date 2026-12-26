import { describe, expect, it } from 'vitest'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import { createTestStore } from '@/store/testing/app-store-test-fixture'
import type { ChatDockLayout } from './chat-dock-layout-state'
import { orphanedNativeChatEmbeddedBacking } from './native-chat-embedded-backing-cleanup'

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

  it('keeps backing referenced by its owner dock layout and orphans only unreferenced durable backing', () => {
    const orphans = orphanedNativeChatEmbeddedBacking({
      chatDockLayoutBySessionId: {
        [OWNER]: dockLayout(['terminal']),
        [OTHER_OWNER]: dockLayout(['terminal', 'browser'])
      },
      tabsByWorktree: {
        wt: [
          terminal('kept-terminal', { embeddedOwnerSessionKey: OWNER }),
          terminal('orphan-browser-owner-terminal', {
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
          browser('orphan-browser', { embeddedOwnerSessionKey: OWNER }),
          browser('other-owner-browser', { embeddedOwnerSessionKey: OTHER_OWNER }),
          browser('draft-browser', {
            embeddedOwnerSessionKey: 'new-session',
            embeddedOwnerTabId: 'draft-tab'
          }),
          browser('unowned-browser', {})
        ]
      }
    })

    expect(orphans.terminalTabIds).toEqual([
      'orphan-browser-owner-terminal',
      'orphan-no-layout-terminal'
    ])
    expect(orphans.browserWorkspaceIds).toEqual(['orphan-browser'])
  })
})
