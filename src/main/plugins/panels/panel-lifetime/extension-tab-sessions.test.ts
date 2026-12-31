import { expect, it } from 'vitest'
import { PluginPanelSessions } from './plugin-panel-sessions'
import {
  claimExtensionTabActivation,
  withExtensionTabActivation
} from '../../commands/extension-tab-activation'

it('isolates same-id tabs across windows, sessions and revisions, revoking only obsolete instances', () => {
  const sessions = new PluginPanelSessions()
  const binding = {
    pluginKey: 'owner.tools',
    surface: 'panel' as const,
    contributionId: 'tools',
    rootDir: '/dev',
    manifestRevision: 'v1'
  }
  const tab = { sessionKey: 'A', instanceId: '1', worktreeId: null, visible: true, revision: 'v1' }
  const issue = (fields: Partial<typeof tab>) =>
    sessions.issue('window1', { ...binding, extensionTab: { ...tab, ...fields } })
  const first = issue({})
  expect(issue({ visible: false })).toBe(first)
  expect(sessions.resolve('window2', first)).toBeNull()
  const second = issue({ sessionKey: 'B' })
  const reloaded = issue({ revision: 'v2' })
  expect(new Set([first, second, reloaded]).size).toBe(3)
  const live = sessions.resolve('window1', first)?.extensionTab
  if (!live) {
    throw new Error('missing session')
  }
  live.dirty = true
  expect(sessions.hasDirtyTab('owner.tools')).toBe(true)
  expect(sessions.hasDirtyTab('other.tools')).toBe(false)
  sessions.revoke('window1', first)
  expect(sessions.hasDirtyTab('owner.tools')).toBe(false)
  expect(sessions.resolve('window1', first)).toBeNull()
  expect(sessions.resolve('window1', second)?.extensionTab?.sessionKey).toBe('B')
  sessions.revokeStaleTabs((binding) => binding.extensionTab?.revision === 'v2')
  expect(sessions.resolve('window1', second)).toBeNull()
  expect(sessions.resolve('window1', reloaded)?.extensionTab?.revision).toBe('v2')
})

it('limits tab activation to one claim by the invoking extension during the user command', async () => {
  const results: unknown[] = []
  const send = (action: unknown) => results.push(action)
  await withExtensionTabActivation('owner.tools', 'A', send, async (key) => {
    expect(claimExtensionTabActivation('other.tools', key)).toBeUndefined()
    claimExtensionTabActivation('owner.tools', key)?.('tools')
    expect(claimExtensionTabActivation('owner.tools', key)).toBeUndefined()
  })
  expect(results).toEqual([
    { type: 'open', extensionKey: 'owner.tools', sessionKey: 'A', id: 'tools' }
  ])
  const unused = await withExtensionTabActivation('owner.tools', 'A', send, async (key) => key)
  expect(claimExtensionTabActivation('owner.tools', unused)).toBeUndefined()
})
