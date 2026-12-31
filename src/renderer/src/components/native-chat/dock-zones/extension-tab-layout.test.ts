import { expect, it } from 'vitest'
import {
  buildPersistedChatDockLayouts,
  runtimeChatDockLayouts
} from '@/lib/workspace/persistence/workspace-session-chat-dock'
import { workspaceSessionStateSchema } from '../../../../../shared/workspace-session/workspace-session-schema'
import { pluginPanelTabKey } from '../../../../../shared/plugins/frames/plugin-tab-key'
import {
  EMPTY_CHAT_DOCK_LAYOUT,
  openDockKind,
  openDockExtensionTab,
  setDockExpandedZone
} from './chat-dock-layout-state'

it('round trips two distinct contributions without putting unknown kinds into legacy zones', () => {
  const first = pluginPanelTabKey('sample.tools', 'usage')
  const second = pluginPanelTabKey('other.tools', 'usage')
  const base = openDockKind(EMPTY_CHAT_DOCK_LAYOUT, 'files')
  const two = openDockExtensionTab(openDockExtensionTab(base, first), second)
  const moved = openDockExtensionTab(two, first, 'bottom')
  const selected = openDockExtensionTab(setDockExpandedZone(moved, 'side'), first)
  expect(selected.expandedZone).toBeNull()
  expect(selected.zones.bottom?.tabs).toEqual([{ kind: 'extension', id: first }])
  expect(selected.zones.side?.tabs.map((t) => t.id)).toEqual(['files', second])
  const stored = buildPersistedChatDockLayouts({ draft: selected, 'new-session': two })!
  expect(stored.draft.zones).toEqual(base.zones)
  const parsed = workspaceSessionStateSchema.parse({
    activeRepoId: null,
    activeWorktreeId: null,
    activeTabId: null,
    tabsByWorktree: {},
    terminalLayoutsByTabId: {},
    chatDockLayoutBySessionId: stored
  })
  expect(runtimeChatDockLayouts(parsed.chatDockLayoutBySessionId)).toEqual({ draft: selected })
})
