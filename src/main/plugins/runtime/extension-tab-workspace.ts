import {
  getConnectionExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId
} from '../../../shared/execution-host/execution-host'
import type { ExtensionTabWorkspace } from '../../../shared/plugins/frames/extension-tab'
import { PLUGIN_WORKSPACE_TERMINAL_LIMIT } from '../../../shared/plugins/workers/plugin-host-api-workspace-context'
import { getRegisteredSshState } from '../../ssh/targets/ssh-target-registry'
import type { PluginRuntimeDelegate } from '../workers/host-api/plugin-host-service-bindings'
import {
  pluginWorkspaceTerminal,
  pluginFrameWorkspaceContext,
  projectPluginWorkspaceContext,
  type PluginAgentStatusRow,
  type PluginWorkspaceTerminal
} from '../workers/host-api/plugin-workspace-projection'

export function captureExtensionHost(hostId: string = LOCAL_EXECUTION_HOST_ID) {
  const host = parseExecutionHostId(hostId)
  if (!host || host.id !== hostId) {
    return null
  }
  if (host.kind !== 'ssh') {
    return { id: host.id, current: () => true }
  }
  const state = getRegisteredSshState(host.targetId)
  if (state?.status !== 'connected' || state.targetId !== host.targetId) {
    return null
  }
  const { providerEpoch, connectionGeneration } = state
  return {
    id: host.id,
    current() {
      const next = getRegisteredSshState(host.targetId)
      return (
        next?.status === 'connected' &&
        next.targetId === host.targetId &&
        next.providerEpoch === providerEpoch &&
        next.connectionGeneration === connectionGeneration
      )
    }
  }
}

export async function listWorkspaceTerminals(
  delegate: Pick<PluginRuntimeDelegate, 'listTerminals' | 'listPairedExtensionTerminals'>,
  worktreeId: string,
  hostId?: string
): Promise<PluginWorkspaceTerminal[]> {
  if (hostId?.startsWith('runtime:')) {
    const rows = await delegate.listPairedExtensionTerminals?.(hostId, worktreeId)
    return (rows ?? []).slice(0, PLUGIN_WORKSPACE_TERMINAL_LIMIT).map(pluginWorkspaceTerminal)
  }
  const { terminals } = await delegate.listTerminals(
    `id:${worktreeId}`,
    PLUGIN_WORKSPACE_TERMINAL_LIMIT,
    { includeVisualLayouts: false }
  )
  return terminals
    .filter(
      (row) =>
        !hostId ||
        (row.executionHostId === hostId &&
          row.worktreeId === worktreeId &&
          row.verdict !== 'unverifiable')
    )
    .slice(0, PLUGIN_WORKSPACE_TERMINAL_LIMIT)
    .map(pluginWorkspaceTerminal)
}

export async function readTabWorkspace(
  delegate: Pick<
    PluginRuntimeDelegate,
    | 'resolveActiveWorktreeContext'
    | 'listTerminals'
    | 'listPairedExtensionTerminals'
    | 'listPairedExtensionAgents'
    | 'listAgentStatuses'
  >,
  tab: ExtensionTabWorkspace
) {
  const host = captureExtensionHost(tab.executionHostId)
  if (!host || !tab.worktreeId) {
    return null
  }
  const context = await delegate.resolveActiveWorktreeContext(tab).catch(() => null)
  if (!context || context.worktreeId !== tab.worktreeId || !host.current()) {
    return null
  }
  const terminals = await listWorkspaceTerminals(delegate, context.worktreeId, host.id).catch(
    () => null
  )
  if (!terminals || !host.current()) {
    return null
  }
  const { worktreeId, identityKey, branch, displayName, path } = context
  const projected = projectPluginWorkspaceContext(
    { worktreeId, identityKey, branch, displayName: displayName === path ? '' : displayName },
    terminals
  )
  return {
    worktreeId,
    context: pluginFrameWorkspaceContext(projected),
    terminals,
    host,
    async agents(): Promise<PluginAgentStatusRow[]> {
      if (!host.id.startsWith('runtime:')) {
        return (delegate.listAgentStatuses?.() ?? []).filter(
          (row) => getConnectionExecutionHostId(row.connectionId) === host.id
        )
      }
      const rows = await delegate.listPairedExtensionAgents?.(host.id, worktreeId).catch(() => [])
      return (rows ?? []).flatMap((raw) => {
        if (raw.restoredUnconfirmed) {
          return []
        }
        const { paneKey, address, state, stateStartedAt, agentType } = raw
        return [
          {
            paneKey,
            terminalHandle: address,
            state,
            stateStartedAt,
            agentType: agentType ?? undefined,
            worktreeId
          }
        ]
      })
    }
  }
}
