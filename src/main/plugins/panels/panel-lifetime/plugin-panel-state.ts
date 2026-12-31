import { createHash } from 'node:crypto'
import type { ExtensionTabWorkspace } from '../../../../shared/plugins/frames/extension-tab'
import {
  pluginDeclarativeStoredValueSchema,
  type PluginDeclarativeStoredValue
} from '../../../../shared/plugins/declarative/plugin-declarative-messages'
import {
  pluginPanelStateRequestSchema,
  type PluginPanelStateResult
} from '../../../../shared/plugins/declarative/plugin-declarative-panel-state'
import { PluginKvStore } from '../../storage/plugin-storage-store'

/**
 * Persisted atoms of components panels, in the plugin's own data folder (`panel-state.json`).
 * No capability: it is the panel's UI state, private to the plugin, like a web page's storage.
 */

/** Workspace ids are paths; a short digest keeps store keys small and path-free. */
function workspacePrefix(workspace: string, hostId?: string): string {
  const remote = hostId && hostId !== 'local'
  const identifier = remote ? JSON.stringify([hostId, workspace]) : workspace
  const digest = createHash('sha256').update(identifier).digest('hex').slice(0, 16)
  return remote ? `workspace-host/${digest}/` : `workspace/${digest}/`
}

function readScope(
  all: Record<string, unknown>,
  prefix: string
): Record<string, PluginDeclarativeStoredValue> {
  const scope: Record<string, PluginDeclarativeStoredValue> = {}
  for (const [storeKey, raw] of Object.entries(all)) {
    if (!storeKey.startsWith(prefix)) {
      continue
    }
    const parsed = pluginDeclarativeStoredValueSchema.safeParse(raw)
    if (parsed.success) {
      scope[storeKey.slice(prefix.length)] = parsed.data
    }
  }
  return scope
}

export function handlePluginPanelStateRequest(
  dependencies: {
    pluginsDataDir: string
    boundWorkspace?: (token: string) => ExtensionTabWorkspace | undefined
    /** The plugin behind a live components-panel session of this owner, or null. */
    resolveComponentsPanel: (sessionToken: string) => string | null
  },
  raw: unknown
): PluginPanelStateResult {
  const parsed = pluginPanelStateRequestSchema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: 'malformed panel state request' }
  }
  const request = parsed.data
  const bound = dependencies.boundWorkspace?.(request.sessionToken)
  const workspace = bound ? bound.worktreeId : request.workspace
  const scope = workspace ? workspacePrefix(workspace, bound?.executionHostId) : null
  const pluginKey = dependencies.resolveComponentsPanel(request.sessionToken)
  if (!pluginKey) {
    return { ok: false, error: 'invalid panel session' }
  }
  const store = new PluginKvStore(dependencies.pluginsDataDir, pluginKey, 'panel-state.json')
  if (request.op === 'read') {
    const all = store.getAll()
    return {
      ok: true,
      state: {
        plugin: readScope(all, 'plugin/'),
        workspace: scope ? readScope(all, scope) : {}
      }
    }
  }
  for (const entry of request.entries) {
    if (entry.scope === 'workspace' && !scope) {
      continue
    }
    const prefix = entry.scope === 'plugin' || !scope ? 'plugin/' : scope
    const written = store.set(`${prefix}${entry.key}`, {
      version: entry.version,
      value: entry.value
    })
    if (!written.ok) {
      return written
    }
  }
  return { ok: true }
}
