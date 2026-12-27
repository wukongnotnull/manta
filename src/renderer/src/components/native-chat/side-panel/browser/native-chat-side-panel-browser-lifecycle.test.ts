import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import { markHydratedBrowserPageHandles } from '@/store/slices/browser/hosts/browser-initialization-presentation-ownership'
import type { BrowserWorkspace } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  closeNativeChatSidePanelBrowsers,
  navigateNativeChatSidePanelBrowser
} from './native-chat-side-panel-browser'

const WORKSPACE = 'wt-1'
const OWNER = 'local:session-1'
const OTHER_OWNER = 'local:session-2'

function embeddedBrowser(id: string, ownerSessionKey: string): BrowserWorkspace {
  return {
    id,
    worktreeId: WORKSPACE,
    url: 'https://example.com/',
    title: id,
    loading: false,
    faviconUrl: null,
    canGoBack: false,
    canGoForward: false,
    loadError: null,
    createdAt: 1,
    embeddedIn: 'native-chat-side-panel',
    embeddedOwnerSessionKey: ownerSessionKey
  }
}

function resetStore(): void {
  const initial = useAppStore.getInitialState()
  useAppStore.setState(
    {
      ...initial,
      remoteBrowserPageHandlesByPageId: markHydratedBrowserPageHandles(
        initial.remoteBrowserPageHandlesByPageId
      )
    },
    true
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  resetStore()
})

describe('embedded browser close ownership', () => {
  it('closes only backing owned by the dock session being closed', () => {
    resetStore()
    useAppStore.setState({
      browserTabsByWorktree: {
        [WORKSPACE]: [
          embeddedBrowser('browser-1', OWNER),
          embeddedBrowser('browser-2', OTHER_OWNER)
        ]
      }
    })

    closeNativeChatSidePanelBrowsers({
      ownerSessionKey: OWNER,
      ownerTabId: 'closing-chat-tab'
    })

    const rows = useAppStore.getState().browserTabsByWorktree[WORKSPACE] ?? []
    expect(rows.some((workspace) => workspace.id === 'browser-1')).toBe(false)
    expect(rows.some((workspace) => workspace.id === 'browser-2')).toBe(true)
  })

  it('navigates the session backing instead of creating another browser', () => {
    resetStore()
    vi.stubGlobal('window', { dispatchEvent: vi.fn() })

    expect(
      navigateNativeChatSidePanelBrowser(
        WORKSPACE,
        { ownerSessionKey: OWNER, ownerTabId: 'chat-tab' },
        'https://example.com/docs'
      )
    ).toBe(true)
    const created = useAppStore.getState().browserTabsByWorktree[WORKSPACE]?.[0]
    expect(created?.embeddedOwnerSessionKey).toBe(OWNER)
    expect(created?.url).toBe('https://example.com/docs')

    expect(
      navigateNativeChatSidePanelBrowser(
        WORKSPACE,
        { ownerSessionKey: OWNER, ownerTabId: 'chat-tab' },
        'https://example.com/other'
      )
    ).toBe(true)
    const rows = useAppStore.getState().browserTabsByWorktree[WORKSPACE] ?? []
    expect(rows).toHaveLength(1)
    expect(rows[0]?.id).toBe(created?.id)
    expect(rows[0]?.url).toBe('https://example.com/other')
  })
})
