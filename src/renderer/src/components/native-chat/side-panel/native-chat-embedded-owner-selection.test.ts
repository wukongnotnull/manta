import { describe, expect, it } from 'vitest'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import { selectNativeChatSidePanelBrowser } from './browser/native-chat-side-panel-browser'
import { selectNativeChatSidePanelTerminal } from './terminal/native-chat-side-panel-terminal'

const terminal = (id: string, owner: Partial<TerminalTab>): TerminalTab => ({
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
})

const browser = (id: string, owner: Partial<BrowserWorkspace>): BrowserWorkspace => ({
  id,
  worktreeId: 'wt',
  url: 'https://example.com',
  title: id,
  loading: false,
  faviconUrl: null,
  canGoBack: false,
  canGoForward: false,
  loadError: null,
  createdAt: 1,
  embeddedIn: 'native-chat-side-panel',
  ...owner
})

describe('embedded owner selection', () => {
  it('selects terminal backing by durable owner and reclaims only the draft owned by the same chat tab', () => {
    const rows = [
      terminal('durable', {
        embeddedOwnerSessionKey: 'local:session-1',
        embeddedOwnerTabId: 'old-chat-tab'
      }),
      terminal('draft', {
        embeddedOwnerSessionKey: 'new-session',
        embeddedOwnerTabId: 'draft-chat-tab'
      }),
      terminal('other', {
        embeddedOwnerSessionKey: 'local:session-2',
        embeddedOwnerTabId: 'other-chat-tab'
      }),
      terminal('unowned', {})
    ]

    expect(
      selectNativeChatSidePanelTerminal(rows, {
        ownerSessionKey: 'local:session-1',
        ownerTabId: 'new-chat-tab'
      })?.id
    ).toBe('durable')
    expect(
      selectNativeChatSidePanelTerminal(rows, {
        ownerSessionKey: 'local:promoted-session',
        ownerTabId: 'draft-chat-tab'
      })?.id
    ).toBe('draft')
    expect(
      selectNativeChatSidePanelTerminal(rows, {
        ownerSessionKey: 'new-session',
        ownerTabId: 'another-draft-tab'
      })
    ).toBeNull()
    expect(
      selectNativeChatSidePanelTerminal(rows, {
        ownerSessionKey: 'local:session-3',
        ownerTabId: 'unrelated-chat-tab'
      })
    ).toBeNull()
  })

  it('selects browser backing by durable owner and never shares drafts across chat tabs', () => {
    const rows = [
      browser('durable', {
        embeddedOwnerSessionKey: 'local:session-1',
        embeddedOwnerTabId: 'old-chat-tab'
      }),
      browser('draft', {
        embeddedOwnerSessionKey: 'new-session',
        embeddedOwnerTabId: 'draft-chat-tab'
      }),
      browser('unowned', {})
    ]

    expect(
      selectNativeChatSidePanelBrowser(rows, {
        ownerSessionKey: 'local:session-1',
        ownerTabId: 'new-chat-tab'
      })?.id
    ).toBe('durable')
    expect(
      selectNativeChatSidePanelBrowser(rows, {
        ownerSessionKey: 'local:promoted-session',
        ownerTabId: 'draft-chat-tab'
      })?.id
    ).toBe('draft')
    expect(
      selectNativeChatSidePanelBrowser(rows, {
        ownerSessionKey: 'new-session',
        ownerTabId: 'another-draft-tab'
      })
    ).toBeNull()
    expect(
      selectNativeChatSidePanelBrowser(rows, {
        ownerSessionKey: 'local:session-3',
        ownerTabId: 'unrelated-chat-tab'
      })
    ).toBeNull()
  })
})
