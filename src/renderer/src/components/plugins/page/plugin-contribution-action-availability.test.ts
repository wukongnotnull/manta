import { beforeEach, expect, it } from 'vitest'
import { useAppStore } from '@/store'
import {
  leavePluginsForWorkspace,
  pluginPanelUnavailableReason
} from './plugin-contribution-action-availability'

const store = useAppStore.getState

beforeEach(() => {
  useAppStore.setState({
    activeView: 'terminal',
    activeWorktreeId: 'worktree-1',
    previousViewBeforePlugins: 'terminal',
    previousViewBeforeSettings: 'tasks'
  })
})

it('closes back to the workspace and can try plugins there after bouncing between Plugins and Settings', () => {
  store().openPluginsPage()
  expect(pluginPanelUnavailableReason(store())).toBeNull()

  store().openSettingsPage()
  store().openPluginsPage()
  expect(pluginPanelUnavailableReason(store())).toBeNull()
  store().closePluginsPage()
  expect(store().activeView).toBe('terminal')

  store().openSettingsPage()
  store().openPluginsPage()
  expect(pluginPanelUnavailableReason(store())).toBeNull()
  store().openSettingsPage()
  store().closeSettingsPage()
  expect(store().activeView).toBe('terminal')

  store().openSettingsPage()
  store().openPluginsPage()
  leavePluginsForWorkspace(store())
  expect(store().activeView).toBe('terminal')
})
