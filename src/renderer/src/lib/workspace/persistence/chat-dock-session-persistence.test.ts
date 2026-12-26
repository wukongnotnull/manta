import { describe, expect, it } from 'vitest'
import { parseWorkspaceSessionSalvaging } from '../../../../../shared/workspace-session/workspace-session-salvage'
import { isWorkspaceSessionRecord } from '../../../../../shared/workspace-session/workspace-session-host-records'
import type { ChatDockLayout } from '@/components/native-chat/dock-zones/chat-dock-layout-state'
import { createTestStore, seedStore } from '@/store/testing/app-store-test-fixture'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../shared/workspace/identity/floating-workspace-id'
import { buildWorkspaceSessionPayload } from './workspace-session'

const SESSION_KEY = 'local:session-1'

const DOCK_LAYOUT: ChatDockLayout = {
  zones: {
    side: {
      tabs: [{ id: 'background-tasks', kind: 'background-tasks' }],
      activeTabId: 'background-tasks'
    },
    bottom: {
      tabs: [{ id: 'terminal', kind: 'terminal' }],
      activeTabId: 'terminal'
    }
  },
  sizes: { side: 0.66, bottom: 0.45 },
  expandedZone: null,
  visible: true,
  launcherSummoned: false
}

function persistedDockLayouts(payload: object): Record<string, unknown> | undefined {
  const layouts: unknown =
    'chatDockLayoutBySessionId' in payload ? payload.chatDockLayoutBySessionId : undefined
  return isWorkspaceSessionRecord(layouts) ? layouts : undefined
}

describe('chat dock workspace-session persistence', () => {
  it('round-trips a dock layout through serialization, validation, and hydration', () => {
    const before = createTestStore()
    seedStore(before, {
      chatDockLayoutBySessionId: {
        [SESSION_KEY]: DOCK_LAYOUT,
        'new-session': { ...DOCK_LAYOUT, visible: true }
      }
    })

    const saved = buildWorkspaceSessionPayload(before.getState())
    expect(persistedDockLayouts(saved)).toEqual({
      [SESSION_KEY]: { ...DOCK_LAYOUT, version: 1 }
    })

    const parsed = parseWorkspaceSessionSalvaging(JSON.parse(JSON.stringify(saved)))
    if (!parsed.ok) {
      throw new Error(parsed.error)
    }
    const restarted = createTestStore()
    restarted.getState().hydrateWorkspaceSession(parsed.value)

    expect(restarted.getState().chatDockLayoutBySessionId).toEqual({
      [SESSION_KEY]: DOCK_LAYOUT
    })
  })

  it('drops only the corrupt or unsupported dock entries and hydrates the valid rest', () => {
    const before = createTestStore()
    seedStore(before, {
      chatDockLayoutBySessionId: {
        [SESSION_KEY]: DOCK_LAYOUT,
        'local:session-2': { ...DOCK_LAYOUT, visible: false },
        'local:session-3': { ...DOCK_LAYOUT, expandedZone: 'bottom' }
      }
    })
    const raw: {
      chatDockLayoutBySessionId: Record<string, { version?: number; zones?: object }>
    } = JSON.parse(JSON.stringify(buildWorkspaceSessionPayload(before.getState())))
    raw.chatDockLayoutBySessionId[SESSION_KEY]!.version = 2
    raw.chatDockLayoutBySessionId['local:session-2']!.zones = { mars: {} }

    const parsed = parseWorkspaceSessionSalvaging(raw)
    if (!parsed.ok) {
      throw new Error(parsed.error)
    }
    const restarted = createTestStore()
    restarted.getState().hydrateWorkspaceSession(parsed.value)

    expect(restarted.getState().chatDockLayoutBySessionId).toEqual({
      'local:session-3': { ...DOCK_LAYOUT, expandedZone: 'bottom' }
    })
  })

  it('round-trips owner-keyed embedded terminal and browser backing records', () => {
    const worktreeId = FLOATING_TERMINAL_WORKTREE_ID
    const embeddedTerminal = {
      id: 'embedded-terminal',
      ptyId: null,
      worktreeId,
      title: 'Terminal',
      customTitle: null,
      color: null,
      sortOrder: 0,
      createdAt: 1,
      embeddedIn: 'native-chat-side-panel' as const,
      embeddedOwnerSessionKey: SESSION_KEY
    }
    const draftTerminal = {
      ...embeddedTerminal,
      id: 'draft-terminal',
      embeddedOwnerSessionKey: 'new-session'
    }
    const embeddedBrowser = {
      id: 'embedded-browser',
      worktreeId,
      url: 'https://example.com/',
      title: 'Example',
      loading: true,
      faviconUrl: null,
      canGoBack: true,
      canGoForward: false,
      loadError: null,
      createdAt: 2,
      activePageId: 'embedded-page',
      pageIds: ['embedded-page'],
      embeddedIn: 'native-chat-side-panel' as const,
      embeddedOwnerSessionKey: SESSION_KEY
    }
    const embeddedPage = {
      id: 'embedded-page',
      workspaceId: embeddedBrowser.id,
      worktreeId,
      url: embeddedBrowser.url,
      title: embeddedBrowser.title,
      loading: true,
      faviconUrl: null,
      canGoBack: true,
      canGoForward: false,
      loadError: null,
      createdAt: 2
    }
    const before = createTestStore()
    seedStore(before, {
      tabsByWorktree: { [worktreeId]: [embeddedTerminal, draftTerminal] },
      ptyIdsByTabId: { [embeddedTerminal.id]: ['pty-embedded'] },
      terminalLayoutsByTabId: {
        [embeddedTerminal.id]: {
          root: { type: 'leaf', leafId: 'leaf-terminal' },
          activeLeafId: 'leaf-terminal',
          expandedLeafId: null,
          ptyIdsByLeafId: { 'leaf-terminal': 'pty-embedded' },
          buffersByLeafId: { 'leaf-terminal': 'terminal output' }
        },
        [draftTerminal.id]: {
          root: { type: 'leaf', leafId: 'leaf-draft' },
          activeLeafId: 'leaf-draft',
          expandedLeafId: null
        }
      },
      localOnlyScrollbackByTabId: {
        [embeddedTerminal.id]: { 'leaf-terminal': 'terminal output' },
        [draftTerminal.id]: { 'leaf-draft': 'draft output' }
      },
      browserTabsByWorktree: { [worktreeId]: [embeddedBrowser] },
      browserPagesByWorkspace: { [embeddedBrowser.id]: [embeddedPage] }
    })

    const saved = buildWorkspaceSessionPayload(before.getState())

    expect(saved.tabsByWorktree[worktreeId] ?? []).toEqual([])
    expect(saved.terminalLayoutsByTabId).not.toHaveProperty(embeddedTerminal.id)
    expect(saved.terminalLayoutsByTabId).not.toHaveProperty(draftTerminal.id)
    expect(saved.localOnlyScrollbackByTabId).not.toHaveProperty(embeddedTerminal.id)
    expect(saved.localOnlyScrollbackByTabId).not.toHaveProperty(draftTerminal.id)
    expect(saved.activeWorktreeIdsOnShutdown).toContain(worktreeId)
    expect(saved.browserTabsByWorktree?.[worktreeId] ?? []).toEqual([])
    expect(saved.browserPagesByWorkspace?.[embeddedBrowser.id]).toHaveLength(1)

    const backing = saved.embeddedBackingByWorktree?.[worktreeId]
    expect(backing?.terminalTabs?.map((tab) => tab.id)).toEqual([embeddedTerminal.id])
    expect(backing?.terminalTabs?.[0]).toMatchObject({
      embeddedIn: 'native-chat-side-panel',
      embeddedOwnerSessionKey: SESSION_KEY
    })
    expect(backing?.terminalLayoutsByTabId).toHaveProperty(embeddedTerminal.id)
    expect(backing?.terminalLayoutsByTabId).not.toHaveProperty(draftTerminal.id)
    expect(backing?.localOnlyScrollbackByTabId).toHaveProperty(embeddedTerminal.id)
    expect(backing?.localOnlyScrollbackByTabId).not.toHaveProperty(draftTerminal.id)
    expect(backing?.browserTabs).toHaveLength(1)
    expect(backing?.browserTabs?.[0]).toMatchObject({
      id: embeddedBrowser.id,
      embeddedIn: 'native-chat-side-panel',
      embeddedOwnerSessionKey: SESSION_KEY,
      loading: false
    })

    const parsed = parseWorkspaceSessionSalvaging(JSON.parse(JSON.stringify(saved)))
    if (!parsed.ok) {
      throw new Error(parsed.error)
    }
    const restarted = createTestStore()
    restarted.getState().hydrateWorkspaceSession(parsed.value)
    restarted.getState().hydrateBrowserSession(parsed.value)

    expect(restarted.getState().tabsByWorktree[worktreeId]?.[0]).toMatchObject({
      id: embeddedTerminal.id,
      embeddedOwnerSessionKey: SESSION_KEY
    })
    expect(restarted.getState().terminalLayoutsByTabId).toHaveProperty(embeddedTerminal.id)
    expect(restarted.getState().browserTabsByWorktree[worktreeId]?.[0]).toMatchObject({
      id: embeddedBrowser.id,
      embeddedOwnerSessionKey: SESSION_KEY
    })
    expect(restarted.getState().browserPagesByWorkspace[embeddedBrowser.id]).toHaveLength(1)
  })
})
