import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { handlePluginPanelStateRequest } from '../panels/panel-lifetime/plugin-panel-state'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { SshConnectionState } from '../../../shared/remote-runtime/ssh/ssh-types'
import { setSshTargetRegistryHandlers } from '../../ssh/targets/ssh-target-registry'
import {
  activeWorkspaceSelectorScopes,
  resolveContextTarget
} from '../../runtime/terminal/wait/active-worktree-context-fallback'
import { acceptsTabEvent } from '../panels/extension-tab-channel'
import {
  bindPluginHostServices,
  type PluginRuntimeDelegate
} from '../workers/host-api/plugin-host-service-bindings'
import {
  createPluginAgentStatusForwarder,
  readPluginWorkspaceChange
} from './plugin-runtime-binding'
import { createPluginServiceHostCall } from './plugin-service-host-call'

const worktreeId = 'same::/private/path'
const tab = (executionHostId: string) => ({
  worktreeId,
  executionHostId,
  sessionKey: 'session',
  instanceId: 'tab',
  visible: true,
  revision: '1'
})
const local = tab('local')
const remote = tab('ssh:demo')
let state: SshConnectionState
beforeEach(() => {
  state = {
    targetId: 'demo',
    status: 'connected',
    connectionGeneration: 1,
    reconnectAttempt: 0,
    error: null
  }
  setSshTargetRegistryHandlers({
    connect: null,
    getState: (target) => (target === 'demo' ? state : undefined)
  })
})
afterEach(() => setSshTargetRegistryHandlers({ connect: null, getState: null }))

function fixture() {
  const paneKey = 'same:pane'
  const base = { worktreeId, tabId: 'same', leafId: 'pane', title: 'local', handle: 'local' }
  const agent = { worktreeId, paneKey, state: 'working' as const, stateStartedAt: 1 }
  const delegate: PluginRuntimeDelegate = {
    resolveActiveWorktreeContext: async (bound) => ({
      worktreeId,
      displayName: bound?.executionHostId ?? 'local',
      path: '/private/path',
      branch: 'main'
    }),
    listTerminals: async () => ({
      terminals: [
        { ...base, executionHostId: 'local' },
        { ...base, executionHostId: 'ssh:demo', title: 'SSH', handle: 'remote' },
        { ...base, executionHostId: 'ssh:other', title: 'another SSH', handle: 'other' },
        { ...base, executionHostId: 'ssh:demo', worktreeId: 'foreign', handle: 'wrong' },
        { ...base, handle: 'unstamped' },
        { ...base, executionHostId: 'ssh:demo', handle: 'stale', verdict: 'unverifiable' }
      ]
    }),
    listAgentStatuses: () => [
      { ...agent, agentType: 'local' },
      { ...agent, connectionId: 'demo', agentType: 'ssh' },
      { ...agent, connectionId: 'other', agentType: 'other' }
    ],
    listPairedExtensionTerminals: async () => [{ handle: 'paired', title: 'Paired' }],
    listPairedExtensionAgents: async () => [
      { ...agent, address: 'paired', agentType: 'paired' },
      { ...agent, address: 'other', agentType: 'restored', restoredUnconfirmed: true }
    ],
    sendTerminal: async () => ({ accepted: false }),
    dispatchPluginNotification: async () => ({ delivered: false })
  }
  const services = bindPluginHostServices({ delegate, pluginsDataDir: '' })
  const call = (binding: ReturnType<typeof tab>, method: string, params?: unknown) =>
    createPluginServiceHostCall(() => ({
      services,
      grantedCapabilities: ['workspace:read', 'agent:read'],
      scope: { extensionTab: binding, assertActive() {} }
    }))('test.tools', method, params, 'panel')
  return { delegate, call }
}

it('binds terminal and agent membership to the host even when workspace and pane ids collide', async () => {
  const { call, delegate } = fixture()
  const session = {
    activeWorktreeId: worktreeId,
    activeWorkspaceExecutionHostId: 'ssh:demo' as const
  }
  expect(resolveContextTarget(session, { worktreeId })).toEqual({ worktreeId, hostId: 'local' })
  expect(activeWorkspaceSelectorScopes('local', true)).toEqual([{ requiredHostId: 'local' }])
  for (const [binding, id, title, agent] of [
    [local, 'local', 'local', 'local'],
    [remote, 'remote', 'SSH', 'ssh'],
    [tab('runtime:desk'), 'paired', 'Paired', 'paired']
  ] as const) {
    const context = {
      displayName: binding.executionHostId,
      branch: 'main',
      terminals: [{ id, title }]
    }
    expect(await call(binding, 'workspace.readContext')).toEqual({ ok: true, value: context })
    expect((await readPluginWorkspaceChange(delegate, binding)).change).toEqual({ context })
    expect(await call(binding, 'agents.list')).toEqual({
      ok: true,
      value: {
        agents: [
          {
            agent,
            terminalId: id,
            title,
            state: 'working',
            stateStartedAt: 1,
            sessionId: null,
            task: null
          }
        ]
      }
    })
  }
  expect(await call(remote, 'agents.list', { workspaceId: 'identity:other' })).toMatchObject({
    ok: false,
    code: 'not_permitted'
  })
})

it('does not share agent event enrichment or delivery between hosts with matching ids', async () => {
  const { delegate } = fixture()
  const result: unknown[] = []
  const done = Promise.withResolvers<void>()
  const forward = createPluginAgentStatusForwarder(delegate, {
    wantsEvent: () => true,
    emitEvent(event, payload, hostId) {
      if (payload && typeof payload === 'object' && 'terminalId' in payload) {
        result.push([
          payload.terminalId,
          acceptsTabEvent(local, event, payload, hostId),
          acceptsTabEvent(remote, event, payload, hostId)
        ])
      }
      if (hostId === 'ssh:demo') {
        done.resolve()
      }
    }
  })
  const project = () => ({
    paneKey: 'same:pane',
    workspaceId: worktreeId,
    state: 'working' as const,
    receivedAt: 1
  })
  forward(project, 'local', null)
  forward(project, 'remote', 'demo')
  await done.promise
  expect(result).toEqual([
    ['local', true, false],
    ['remote', false, true]
  ])
})

it('rejects stale in-flight reads after SSH reconnect and withholds disconnected hosts', async () => {
  const { delegate, call } = fixture()
  const list = delegate.listTerminals
  delegate.listTerminals = async () => {
    state.connectionGeneration = 2
    return list()
  }
  expect(await call(remote, 'workspace.readContext')).toEqual({ ok: true, value: null })
  state.status = 'disconnected'
  expect(await call(remote, 'agents.list')).toEqual({ ok: true, value: { agents: [] } })
  expect((await readPluginWorkspaceChange(delegate, remote)).change.context).toBeNull()
  expect(await call(local, 'workspace.readContext')).toMatchObject({
    ok: true,
    value: { terminals: [{ id: 'local' }] }
  })
})

it('isolates workspace atoms by the bound host and ignores a caller-supplied workspace', () => {
  const pluginsDataDir = mkdtempSync(join(tmpdir(), 'manta-extension-workspace-'))
  try {
    const access = (binding: ReturnType<typeof tab>, write = false) =>
      handlePluginPanelStateRequest(
        {
          pluginsDataDir,
          resolveComponentsPanel: () => 'test.tools',
          boundWorkspace: () => binding
        },
        {
          sessionToken: 'owner',
          workspace: 'spoofed',
          ...(write
            ? {
                op: 'write',
                entries: [{ key: 'filter', value: 'ssh-only', scope: 'workspace', version: 1 }]
              }
            : { op: 'read' })
        }
      )
    expect(access(remote, true)).toEqual({ ok: true })
    expect(access(remote)).toEqual({
      ok: true,
      state: { plugin: {}, workspace: { filter: { version: 1, value: 'ssh-only' } } }
    })
    for (const binding of [
      local,
      tab('ssh:other'),
      tab('runtime:server'),
      { ...remote, worktreeId: 'spoofed' }
    ]) {
      expect(access(binding)).toEqual({ ok: true, state: { plugin: {}, workspace: {} } })
    }
  } finally {
    rmSync(pluginsDataDir, { recursive: true, force: true })
  }
})
