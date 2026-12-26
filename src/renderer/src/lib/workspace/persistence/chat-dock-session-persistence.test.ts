import { describe, expect, it } from 'vitest'
import { parseWorkspaceSessionSalvaging } from '../../../../../shared/workspace-session/workspace-session-salvage'
import type { ChatDockLayout } from '@/components/native-chat/dock-zones/chat-dock-layout-state'
import { createTestStore, seedStore } from '@/store/testing/app-store-test-fixture'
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
  return (payload as Record<string, unknown>).chatDockLayoutBySessionId as
    | Record<string, unknown>
    | undefined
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
    const raw = JSON.parse(JSON.stringify(buildWorkspaceSessionPayload(before.getState()))) as {
      chatDockLayoutBySessionId: Record<string, { version?: number; zones?: object }>
    }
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
})
