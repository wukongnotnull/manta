import {
  extensionTabTargetSessionKey,
  openExtensionTab
} from '@/components/native-chat/dock-zones/extension-tab-actions'
import { pluginPanelTabKey } from '../../../../../shared/plugins/frames/plugin-tab-key'
import { translate } from '@/i18n/i18n'
import type { ActivePluginCommand } from '@/store/plugins/catalog/plugin-contribution-catalog'
import { dispatchAppCommand, type AppCommandSource } from '../../app-commands/app-command-dispatch'

/** Resolves with whatever a worker handler returned; built-in actions return nothing. */
export async function executePluginCommand(
  command: ActivePluginCommand,
  source: AppCommandSource
): Promise<unknown> {
  const userInitiated = source === 'plugin-keybinding' || source === 'plugin-palette'
  if (command.handler.type === 'built-in') {
    if (command.handler.action === 'tabs.open') {
      const id = command.handler.tabId
      if (!userInitiated || !id || !openExtensionTab(pluginPanelTabKey(command.pluginKey, id))) {
        throw new Error(
          translate('extensionTabs.needsSession', 'Choose a session to open this tab.')
        )
      }
      return undefined
    }
    if (!dispatchAppCommand(command.handler.action, source)) {
      throw new Error('built-in action is unavailable in the current context')
    }
    return undefined
  }
  const tabSessionKey = userInitiated ? extensionTabTargetSessionKey() : null
  return window.api.plugins.invokeCommand({
    ...(tabSessionKey ? { tabSessionKey } : {}),
    pluginKey: command.pluginKey,
    commandId: command.id
  })
}
