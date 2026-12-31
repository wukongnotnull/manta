import {
  clearExtensionTabDraft,
  deleteExtensionTabSession
} from '../../plugins/panels/extension-tab-storage'
import { onPluginRemoved } from '../../plugins/installation/plugin-removal-events'
import { panelSessionTokenSchema } from '../../../shared/plugins/frames/plugin-frame-bridge'
import { readSystemMemoryLevel } from '../../memory/system-memory-pressure'
import { BrowserWindow } from 'electron'
import { z } from 'zod'
import { getPluginsDataDir } from '../../plugins/discovery/plugin-discovery'
import type { PluginService } from '../../plugins/plugin-service'
import { rendererPanelOwner } from './plugin-panel-owner-key'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'

let stopRemovalWatch: (() => void) | undefined
export function registerExtensionTabHandlers(
  pluginService: PluginService,
  ipc: IpcHandleRegistrar
): void {
  stopRemovalWatch?.()
  stopRemovalWatch = onPluginRemoved((key) => {
    pluginService.panels.revokeStaleTabs()
    clearExtensionTabDraft(getPluginsDataDir(pluginService.options.userDataPath), key)
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send('extensions:tabRemoved', key)
      }
    }
  })
  ipc.handle('extensions:releaseTab', ({ sender }, token: unknown) => {
    pluginService.panels.revokeSession(
      rendererPanelOwner(sender.id),
      panelSessionTokenSchema.parse(token)
    )
  })
  ipc.handle('extensions:setTabVisible', ({ sender }, token: unknown, visible: unknown) => {
    const tab = pluginService.panels.sessionCaller(
      rendererPanelOwner(sender.id),
      panelSessionTokenSchema.parse(token)
    )?.extensionTab
    if (tab) {
      tab.visible = z.boolean().parse(visible)
    }
  })
  ipc.handle('extensions:shouldDiscardHiddenTabs', () => readSystemMemoryLevel() !== 'none')
  ipc.handle('extensions:deleteTabSession', async (_event, sessionKey: unknown) => {
    const key = z.string().min(1).max(4096).parse(sessionKey)
    pluginService.panels.revokeStaleTabs(key)
    return deleteExtensionTabSession(getPluginsDataDir(pluginService.options.userDataPath), key)
  })
}
