import type { ExtensionTabBinding } from '../../../shared/plugins/frames/extension-tab'
import type { PluginPanelPush } from '../../../shared/plugins/workers/plugin-panel-bridge-protocol'
export type PushChannel = {
  tab?: ExtensionTabBinding
  lastContext?: string
  generation: number
  pluginKey: string
  deliver: (push: PluginPanelPush) => void
}

export function acceptsTabEvent(
  tab: ExtensionTabBinding | undefined,
  event: string,
  data: object,
  hostId?: string | null
): boolean {
  if (!tab || event === 'editor.typography.changed') {
    return true
  }
  return (
    event === 'agent.status.changed' &&
    (tab.executionHostId ?? 'local') === hostId &&
    !!tab.worktreeId &&
    'workspaceId' in data &&
    data.workspaceId === tab.worktreeId
  )
}

export function tabEventPayload(channel: PushChannel, event: string, payload: unknown): unknown {
  if (!channel.tab || event !== 'agent.status.changed' || !payload || typeof payload !== 'object') {
    return payload
  }
  return {
    workspaceId: null,
    paneKey: Reflect.get(payload, 'paneKey'),
    terminalId: Reflect.get(payload, 'terminalId'),
    state: Reflect.get(payload, 'state'),
    receivedAt: Reflect.get(payload, 'receivedAt'),
    mainAgent: Reflect.get(payload, 'mainAgent')
  }
}
