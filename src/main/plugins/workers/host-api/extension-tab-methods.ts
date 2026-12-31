import { EXTENSION_TABS_API as api } from '../../../../shared/plugins/workers/extension-tabs-api'
import type { PluginHostResult } from '../../../../shared/plugins/workers/plugin-host-api'
import { bind, type PluginHostMethodContext } from './plugin-host-method-bind'
import { PluginHostCallError } from './plugin-host-call-scope'
import { extensionTabStorage } from '../../panels/extension-tab-storage'

function instance({ scope }: PluginHostMethodContext) {
  const tab = scope.extensionTab
  if (!tab || !scope.panel || !scope.sendTabAction) {
    throw new PluginHostCallError('not_permitted', 'an open desktop extension tab is required')
  }
  return { tab, ...tab, id: scope.panel.contributionId, send: scope.sendTabAction }
}

function storage<M extends Extract<keyof typeof api, `tabs.state.${string}`>>(
  method: M,
  params: unknown,
  ctx: PluginHostMethodContext
): PluginHostResult<M> {
  const { sessionKey, worktreeId, executionHostId, id } = instance(ctx)
  const dataDir = ctx.services.extensionDataDir
  if (!dataDir) {
    throw new PluginHostCallError('unavailable', 'session storage unavailable')
  }
  const result = extensionTabStorage({
    method,
    params,
    dataDir,
    extensionKey: ctx.pluginId,
    tabId: id,
    sessionKey,
    worktreeId,
    executionHostId
  })
  if (!result.ok) {
    throw new PluginHostCallError(result.code, result.error)
  }
  return result.value as PluginHostResult<M>
}

export const EXTENSION_TAB_HANDLERS = {
  'tabs.getContext': bind(api['tabs.getContext'], async (_params, ctx) => {
    const { id, visible } = instance(ctx)
    return { id, visible }
  }),
  'tabs.setDirty': bind(api['tabs.setDirty'], async ({ dirty }, ctx) => {
    const { sessionKey, instanceId, id, send, tab } = instance(ctx)
    tab.dirty = dirty
    send({ type: 'dirty', extensionKey: ctx.pluginId, sessionKey, instanceId, id, dirty })
    return { ok: true as const }
  }),
  'tabs.open': bind(api['tabs.open'], async ({ id }, ctx) => {
    if (!ctx.scope.declaredTabs?.includes(id)) {
      throw new PluginHostCallError('invalid_params', 'undeclared extension tab')
    }
    if (ctx.surface === 'worker') {
      if (!ctx.scope.openFromCommand) {
        throw new PluginHostCallError('not_permitted', 'a user command is required')
      }
      ctx.scope.openFromCommand(id)
    } else {
      const { sessionKey, instanceId, visible, send } = instance(ctx)
      if (!visible) {
        throw new PluginHostCallError('not_permitted', 'hidden tab')
      }
      send({ type: 'open', extensionKey: ctx.pluginId, sessionKey, instanceId, id })
    }
    return { opened: true as const }
  }),
  'tabs.state.get': bind(api['tabs.state.get'], async (params, ctx) =>
    storage('tabs.state.get', params, ctx)
  ),
  'tabs.state.set': bind(api['tabs.state.set'], async (params, ctx) =>
    storage('tabs.state.set', params, ctx)
  ),
  'tabs.state.delete': bind(api['tabs.state.delete'], async (params, ctx) =>
    storage('tabs.state.delete', params, ctx)
  ),
  'tabs.state.keys': bind(api['tabs.state.keys'], async (params, ctx) =>
    storage('tabs.state.keys', params, ctx)
  )
}
