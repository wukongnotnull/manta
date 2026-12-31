import { expect, it } from 'vitest'
import { makeTestStatus } from './mobile-relay-server-project-catalogs.test-fixture'
import type { MobileDesktopRelayHosts } from './mobile-desktop-relay-hosts'
import { readPairedExtensionTerminals } from './extension-tab-remote-workspace'

it('withholds terminals outside the bound workspace or from a superseded pairing', async () => {
  const environment = { id: 'desk', name: 'Desk', runtimeId: 'server', pairingRevision: 1 }
  const hosts: Pick<MobileDesktopRelayHosts, 'list' | 'call'> = {
    list: () => ({
      environments: [environment],
      statusByEnvironmentId: new Map([['desk', makeTestStatus('server')]]),
      sshTargetLabels: new Map(),
      sshConnectionStates: new Map()
    }),
    call: async () => ({
      id: 'read',
      ok: true,
      _meta: { runtimeId: 'server' },
      result: {
        terminals: [
          { worktreeId: 'a', handle: 'first', preview: 'private' },
          { worktreeId: 'b', handle: 'other' },
          { worktreeId: 'a', handle: 'old', verdict: 'unverifiable' }
        ]
      }
    })
  }
  const read = () => readPairedExtensionTerminals(hosts, 'runtime:desk', 'a', 1000)
  expect(await read()).toEqual([{ handle: 'first', title: null }])
  const answer = hosts.call
  hosts.call = async (...args) => {
    const reply = await answer(...args)
    environment.pairingRevision++
    return reply
  }
  await expect(read()).rejects.toThrow('Extension workspace unavailable')
})
