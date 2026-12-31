import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import {
  extensionTabBindingSchema,
  type ExtensionTabBinding
} from '../../../shared/plugins/frames/extension-tab'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import type { PluginFrameEntry } from '../../../shared/plugins/frames/plugin-frame-bridge'
import type { Store } from '../../persistence/loading-store/store'
import type { PluginService } from '../../plugins/plugin-service'
import { bindPluginPanelOwnerLifecycle } from '../../plugins/panels/panel-lifetime/plugin-panel-owner-lifecycle'
import { preparePluginFrameGuest } from '../../plugins/panels/guest-isolation/plugin-frame-guest-sessions'
import { isPluginFrameIsolationEnabled } from '../../plugins/panels/guest-isolation/plugin-frame-isolation'
import {
  notePluginFrameTheme,
  pluginFrameThemeSchema
} from '../../plugins/panels/guest-isolation/plugin-frame-theme-snapshot'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import { rendererPanelOwner } from './plugin-panel-owner-key'

const readPanelEntryArgsSchema = lazyZodSchema(() =>
  z.object({
    pluginKey: z.string().min(1),
    panelId: z.string().min(1),
    extensionTab: extensionTabBindingSchema.optional(),
    theme: pluginFrameThemeSchema.optional()
  })
)

const readCustomEditorEntryArgsSchema = lazyZodSchema(() =>
  z.object({
    pluginKey: z.string().min(1),
    editorId: z.string().min(1),
    theme: pluginFrameThemeSchema.optional()
  })
)

export { rendererPanelOwner }

type FrameRequest = {
  pluginKey: string
  surface: 'panel' | 'editor'
  id: string
  extensionTab?: ExtensionTabBinding
}

/** Desktop frame entries: an isolated guest, or (kill switch off) the srcdoc iframe document. */
export function registerPluginFrameEntryHandlers(
  store: Pick<Store, 'getSettings'>,
  pluginService: PluginService,
  ipc: IpcHandleRegistrar = ipcMain
): void {
  const openFrameEntry = async (
    sender: IpcMainInvokeEvent['sender'],
    frame: FrameRequest
  ): Promise<PluginFrameEntry | null> => {
    const ownerKey = rendererPanelOwner(sender.id)
    const ownerLease = bindPluginPanelOwnerLifecycle(sender, () =>
      pluginService.panels.revokeOwner(ownerKey)
    )
    await pluginService.whenReady()
    const isolated = isPluginFrameIsolationEnabled(store.getSettings())
    // Why no shell for guests: the guest loads (and main verifies) its own document.
    const guest = isolated
      ? await preparePluginFrameGuest(frame.pluginKey, frame.surface, frame.id)
      : undefined
    if (frame.extensionTab && !guest) {
      throw new Error('TAB_ISOLATION_REQUIRED')
    }
    if (isolated && !guest) {
      return null
    }
    const options = {
      shell: !isolated,
      ...(frame.extensionTab && guest
        ? {
            extensionTab: {
              ...frame.extensionTab,
              revision: new URL(guest.url).searchParams.get('rev') ?? '',
              visible: false
            }
          }
        : {})
    }
    const { pluginKey, id } = frame
    const isCurrent = ownerLease.isCurrent
    // Why not revoke on a stale load: the owner key may already belong to a successor document.
    const entry =
      frame.surface === 'panel'
        ? await pluginService.panels.open(ownerKey, pluginKey, id, isCurrent, options)
        : await pluginService.panels.openCustomEditor(ownerKey, pluginKey, id, isCurrent, options)
    if (entry && guest && frame.extensionTab) {
      const session = pluginService.panels.sessionCaller(ownerKey, entry.sessionToken)
      if (!session) {
        return null
      }
      const url = new URL(guest.url)
      url.searchParams.set('instance', session.caller.id)
      return { ...entry, guest: { ...guest, url: url.href } }
    }
    return entry && guest ? { ...entry, guest } : entry
  }

  ipc.handle('plugins:readPanelEntry', (event, args: unknown) => {
    const parsed = readPanelEntryArgsSchema.parse(args)
    notePluginFrameTheme(parsed.theme)
    return openFrameEntry(event.sender, {
      pluginKey: parsed.pluginKey,
      surface: 'panel',
      extensionTab: parsed.extensionTab,
      id: parsed.panelId
    })
  })

  ipc.handle('plugins:readCustomEditorEntry', (event, args: unknown) => {
    const parsed = readCustomEditorEntryArgsSchema.parse(args)
    notePluginFrameTheme(parsed.theme)
    return openFrameEntry(event.sender, {
      pluginKey: parsed.pluginKey,
      surface: 'editor',
      id: parsed.editorId
    })
  })
}
