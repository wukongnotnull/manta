import { afterEach, describe, expect, it, vi } from 'vitest'
import { STRUCTURED_AGENT_SESSION_RUNTIME_CAPABILITY } from '../../../../shared/agent-session/capabilities/agent-session-runtime-capabilities'
import { STRUCTURED_AGENT_SESSION_REGISTERED_AGENTS_RUNTIME_CAPABILITY } from '../../../../shared/agent-session/capabilities/structured-agent-session-surface-capabilities'
import { setLocalRuntimeCapabilitiesForTests } from '@/runtime/hosts/capabilities/local-runtime-capabilities'
import { forgetHostStructuredAgents } from '@/runtime/native-chat/agent-catalogs/host-structured-agents'
import * as runtimeRpcCall from '@/runtime/rpc/calls/runtime-rpc-call'
import { createTestStore } from '@/store/testing/app-store-test-fixture'
import { resolveNewSessionWorktreeLaunchRoute } from './resolve-new-session-submit-target'

describe('resolveNewSessionWorktreeLaunchRoute', () => {
  afterEach(() => {
    setLocalRuntimeCapabilitiesForTests(null)
    forgetHostStructuredAgents(['local'])
    vi.restoreAllMocks()
  })

  it('awaits host structured agents and routes antigravity to structured-native-chat even when settings.agentDefaultSurface is unset', async () => {
    setLocalRuntimeCapabilitiesForTests([
      STRUCTURED_AGENT_SESSION_RUNTIME_CAPABILITY,
      STRUCTURED_AGENT_SESSION_REGISTERED_AGENTS_RUNTIME_CAPABILITY
    ])
    vi.spyOn(runtimeRpcCall, 'callRuntimeRpc').mockResolvedValue({
      agents: [{ agent: 'antigravity', capabilities: { steering: 'queue' } }]
    })

    const store = createTestStore()
    store.setState({
      settings: null,
      repos: [
        {
          id: 'repo-1',
          path: '/repos/demo',
          displayName: 'demo',
          badgeColor: '#000',
          addedAt: 1,
          kind: 'git'
        }
      ]
    })

    const route = await resolveNewSessionWorktreeLaunchRoute({
      getStore: () => store.getState(),
      agent: 'antigravity',
      repoId: 'repo-1',
      hostId: 'local',
      prompt: '测试新建工作区树'
    })

    expect(route).toBe('structured-native-chat')
  })

  it('falls back to terminal-tui on direct ssh hosts where structured chat is unsupported', async () => {
    const store = createTestStore()
    store.setState({
      settings: null,
      repos: [
        {
          id: 'repo-ssh',
          path: '/remote/demo',
          displayName: 'demo',
          badgeColor: '#000',
          addedAt: 1,
          kind: 'git',
          connectionId: 'ssh-1',
          executionHostId: 'ssh:ssh-1'
        }
      ]
    })

    const route = await resolveNewSessionWorktreeLaunchRoute({
      getStore: () => store.getState(),
      agent: 'claude',
      repoId: 'repo-ssh',
      hostId: 'ssh:ssh-1',
      prompt: 'hello'
    })

    expect(route).toBe('terminal-tui')
  })

  it('routes directly to terminal-tui when terminal surface is requested even if structured chat is supported', async () => {
    setLocalRuntimeCapabilitiesForTests([
      STRUCTURED_AGENT_SESSION_RUNTIME_CAPABILITY,
      STRUCTURED_AGENT_SESSION_REGISTERED_AGENTS_RUNTIME_CAPABILITY
    ])
    const rpcSpy = vi.spyOn(runtimeRpcCall, 'callRuntimeRpc').mockResolvedValue({
      agents: [{ agent: 'antigravity', capabilities: { steering: 'queue' } }]
    })

    const store = createTestStore()
    store.setState({
      settings: null,
      repos: [
        {
          id: 'repo-1',
          path: '/repos/demo',
          displayName: 'demo',
          badgeColor: '#000',
          addedAt: 1,
          kind: 'git'
        }
      ]
    })

    const route = await resolveNewSessionWorktreeLaunchRoute({
      getStore: () => store.getState(),
      agent: 'antigravity',
      repoId: 'repo-1',
      hostId: 'local',
      prompt: 'start in terminal',
      requestedSurface: 'terminal'
    })

    expect(route).toBe('terminal-tui')
    expect(rpcSpy).not.toHaveBeenCalled()
  })
})
