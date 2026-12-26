import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import { markHydratedBrowserPageHandles } from '@/store/slices/browser/hosts/browser-initialization-presentation-ownership'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { ChatDockLayout } from './chat-dock-layout-state'

const mocks = vi.hoisted(() => ({
  callRuntimeRpc: vi.fn(),
  activations: 0,
  deactivations: 0,
  removalListeners: new Set<(sessionIds: readonly string[]) => void>(),
  snapshotListeners: new Set<() => void>()
}))

vi.mock('@/runtime/rpc/calls/runtime-rpc-call', () => ({
  callRuntimeRpc: mocks.callRuntimeRpc
}))
vi.mock('@/runtime/native-chat/status/structured-agent-session-status-feed', () => ({
  getStructuredAgentSessionStatusFeed: () => ({
    activate: () => {
      mocks.activations += 1
      return () => {
        mocks.deactivations += 1
      }
    },
    subscribeSnapshots: (listener: () => void) => {
      mocks.snapshotListeners.add(listener)
      return () => mocks.snapshotListeners.delete(listener)
    },
    subscribeRemovals: (listener: (sessionIds: readonly string[]) => void) => {
      mocks.removalListeners.add(listener)
      return () => mocks.removalListeners.delete(listener)
    }
  })
}))

const { startNativeChatEmbeddedBackingLifecycle } =
  await import('./native-chat-embedded-backing-lifecycle')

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

function dockLayout(): ChatDockLayout {
  return {
    zones: { side: { tabs: [{ id: 'browser', kind: 'browser' }], activeTabId: 'browser' } },
    sizes: {},
    expandedZone: null,
    visible: true,
    launcherSummoned: false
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

function seedBacking(): void {
  useAppStore.setState({
    chatDockLayoutBySessionId: {
      [OWNER]: dockLayout(),
      [OTHER_OWNER]: dockLayout()
    },
    browserTabsByWorktree: {
      [WORKSPACE]: [embeddedBrowser('browser-1', OWNER), embeddedBrowser('browser-2', OTHER_OWNER)]
    }
  })
}

function rows(): BrowserWorkspace[] {
  return useAppStore.getState().browserTabsByWorktree[WORKSPACE] ?? []
}

const flush = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

let stopLifecycle: (() => void) | null = null

afterEach(() => {
  stopLifecycle?.()
  stopLifecycle = null
  resetStore()
  mocks.callRuntimeRpc.mockReset()
  mocks.activations = 0
  mocks.deactivations = 0
  mocks.removalListeners.clear()
  mocks.snapshotListeners.clear()
})

describe('native chat embedded backing lifecycle', () => {
  it('retires only the owner session named by an authoritative removal event', async () => {
    resetStore()
    seedBacking()
    mocks.callRuntimeRpc.mockResolvedValue({
      existingSessionIds: ['session-1', 'session-2']
    })
    stopLifecycle = startNativeChatEmbeddedBackingLifecycle()
    await flush()

    for (const listener of mocks.removalListeners) {
      listener(['session-1'])
    }
    await flush()

    expect(rows().map((workspace) => workspace.id)).toEqual(['browser-2'])
    expect(useAppStore.getState().chatDockLayoutBySessionId[OWNER]).toBeUndefined()
    expect(useAppStore.getState().chatDockLayoutBySessionId[OTHER_OWNER]).toBeDefined()
  })

  it('preserves backing when the initial presence probe cannot prove deletion', async () => {
    resetStore()
    seedBacking()
    mocks.callRuntimeRpc.mockRejectedValue(new Error('host offline'))
    stopLifecycle = startNativeChatEmbeddedBackingLifecycle()
    await flush()

    expect(rows()).toHaveLength(2)
    expect(useAppStore.getState().chatDockLayoutBySessionId[OWNER]).toBeDefined()
  })

  it('retires backing omitted from a successful host presence answer', async () => {
    resetStore()
    seedBacking()
    mocks.callRuntimeRpc.mockResolvedValue({ existingSessionIds: ['session-2'] })
    stopLifecycle = startNativeChatEmbeddedBackingLifecycle()
    await flush()

    expect(rows().map((workspace) => workspace.id)).toEqual(['browser-2'])
    expect(useAppStore.getState().chatDockLayoutBySessionId[OWNER]).toBeUndefined()
    expect(useAppStore.getState().chatDockLayoutBySessionId[OTHER_OWNER]).toBeDefined()
  })
})
