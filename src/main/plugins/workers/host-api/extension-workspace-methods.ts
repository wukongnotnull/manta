import { z } from 'zod'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { PLUGIN_HOST_API as api } from '../../../../shared/plugins/workers/plugin-host-api'
import { bind } from './plugin-host-method-bind'
import { PluginHostCallError } from './plugin-host-call-scope'
import {
  pluginHostRpc as rpc,
  pluginWorkspaceSelector as workspaceSelector
} from './plugin-host-runtime-call'
import {
  projectPluginWorkspaceAgents,
  pluginFrameWorkspaceContext,
  projectPluginWorkspaceContext
} from './plugin-workspace-projection'

const worktreeShowAnswer = lazyZodSchema(() => z.object({ worktree: z.object({ id: z.string() }) }))
export const EXTENSION_WORKSPACE_HANDLERS = {
  'workspace.readContext': bind(
    api['workspace.readContext'],
    async (_params, { services, surface, scope }) => {
      if (scope.extensionTab) {
        return (await services.readTabWorkspace?.(scope.extensionTab))?.context ?? null
      }
      const context = await services.resolveActiveWorktreeContext()
      // A remote host may be unreachable; its workspace context still exists, so omit only its terminals.
      const terminals = context
        ? await services.listWorktreeTerminals(context.worktreeId).catch(() => [])
        : []
      const projected = projectPluginWorkspaceContext(context, terminals)
      return surface === 'worker' ? projected : pluginFrameWorkspaceContext(projected)
    }
  ),
  'agents.list': bind(api['agents.list'], async (params, { services, scope }) => {
    if (scope.extensionTab) {
      const snapshot = await services.readTabWorkspace?.(scope.extensionTab)
      if (!snapshot || !snapshot.host.current()) {
        return { agents: [] }
      }
      const { context, terminals, host, worktreeId } = snapshot
      if (params?.workspaceId && params.workspaceId !== context?.workspaceId) {
        throw new PluginHostCallError('not_permitted', 'workspace does not own this tab')
      }
      const rows = await snapshot.agents()
      return {
        agents: host.current() ? projectPluginWorkspaceAgents(worktreeId, terminals, rows) : []
      }
    }
    const worktreeId = params?.workspaceId
      ? worktreeShowAnswer.parse(
          await rpc(services)(
            'worktree.show',
            { worktree: workspaceSelector(params.workspaceId), matchFolderWorkspaces: true },
            scope.signal ? { signal: scope.signal } : {}
          )
        ).worktree.id
      : (await services.resolveActiveWorktreeContext())?.worktreeId
    if (!worktreeId) {
      return { agents: [] }
    }
    const terminals = await services.listWorktreeTerminals(worktreeId).catch(() => [])
    return {
      agents: projectPluginWorkspaceAgents(
        worktreeId,
        terminals,
        services.listAgentStatuses(),
        // Only read when the workspace has agents: it reads the orchestration database.
        () => services.listAgentTaskTitles?.() ?? new Map()
      )
    }
  })
}
