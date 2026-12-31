import { useEffect } from 'react'
import { create } from 'zustand'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { registerWindowCloseGuard } from '@/app-shell/shutdown/window-close-request-coordinator'
import { translate } from '@/i18n/i18n'
import {
  useConfirmationDialog,
  type ConfirmationDialogContextValue
} from '@/components/dismiss/confirmation/confirmation-dialog-context'
import {
  collectActivePluginPanels,
  usePluginPanelsStore
} from '@/store/plugins/catalog/plugin-contribution-catalog'
import {
  pluginPanelTabKey,
  isPluginPanelTabKey
} from '../../../../../shared/plugins/frames/plugin-tab-key'
import { extensionTabSourceView, extensionTabTargetSessionKey } from './extension-tab-target'
import { DOCK_ZONE_IDS, type DockZoneId, type ChatDockLayout } from './chat-dock-layout-state'
import { syncExtensionTabLayouts } from './extension-tab-window-sync'
import { recordExtensionTabOpen } from './extension-tab-recents'

const empty = new Set<string>()
const useDirty = create<Map<string, ReadonlySet<string>>>(() => new Map())
export function useDirtyExtensionTabKeys(sessionKey: string): ReadonlySet<string> {
  return useDirty((s) => s.get(sessionKey) ?? empty)
}
function setDirty(session: string, key: string, dirty: boolean): void {
  const state = useDirty.getState()
  const keys = new Set(state.get(session))
  if (keys.has(key) === dirty) {
    return
  }
  if (dirty) {
    keys.add(key)
  } else {
    keys.delete(key)
  }
  const next = new Map(state)
  if (keys.size) {
    next.set(session, keys)
  } else {
    next.delete(session)
  }
  useDirty.setState(next, true)
}

type LiveTab = { sessionKey: string; tabKey: string; reload: () => void; visible: () => boolean }
const live = new Map<string, LiveTab>()
export function registerExtensionTab(id: string, tab: LiveTab): () => void {
  live.set(id, tab)
  return () => {
    live.delete(id)
  }
}
let ask: ConfirmationDialogContextValue | undefined
function confirmDiscard(count: number): Promise<boolean> {
  if (!count) {
    return Promise.resolve(true)
  }
  return (
    ask?.({
      title: translate('extensionTabs.discardTitle', 'Discard unsaved changes?'),
      description: translate(
        'extensionTabs.discardMessage',
        'Closing these tabs will discard unsaved changes ({{total}} affected).',
        { total: count }
      ),
      confirmLabel: translate('extensionTabs.discardAction', 'Discard changes'),
      confirmVariant: 'destructive'
    }) ?? Promise.resolve(false)
  )
}
export function confirmCloseExtensionTabs(
  sessionKey: string,
  tabIds: readonly string[]
): Promise<boolean> {
  const dirty = useDirty.getState().get(sessionKey)
  return confirmDiscard(tabIds.filter((id) => dirty?.has(id)).length)
}
export function reloadExtensionTab(sessionKey: string, tabKey: string): void {
  void confirmCloseExtensionTabs(sessionKey, [tabKey]).then((allowed) => {
    if (!allowed) {
      return
    }
    setDirty(sessionKey, tabKey, false)
    for (const tab of live.values()) {
      if (tab.sessionKey === sessionKey && tab.tabKey === tabKey) {
        tab.reload()
      }
    }
  })
}

export { canOpenExtensionTab, extensionTabTargetSessionKey } from './extension-tab-target'

export function openExtensionTab(
  tabKey: string,
  options: { sessionKey?: string; zone?: DockZoneId } = {}
): boolean {
  const session = options.sessionKey ?? extensionTabTargetSessionKey()
  if (!session || isWebClientLocation() || !isPluginPanelTabKey(tabKey)) {
    return false
  }
  if (
    !collectActivePluginPanels(usePluginPanelsStore.getState().plugins).some(
      (p) => p.tabKey === tabKey
    )
  ) {
    return false
  }
  const view = extensionTabSourceView(useAppStore.getState())
  if (view !== useAppStore.getState().activeView) {
    if (session !== extensionTabTargetSessionKey()) {
      return false
    }
    appStoreActions.setActiveView(view)
  }
  appStoreActions.openChatDockExtension(session, tabKey, options.zone)
  recordExtensionTabOpen(tabKey)
  return true
}

export function extensionTabZone(
  layout: ChatDockLayout | undefined,
  key: string
): DockZoneId | undefined {
  return DOCK_ZONE_IDS.find((z) =>
    layout?.zones[z]?.tabs.some((t) => t.id === key && t.kind === 'extension')
  )
}
function removeTabs(matches: (id: string) => boolean): void {
  const layouts = useAppStore.getState().chatDockLayoutBySessionId
  for (const [session, layout] of Object.entries(layouts)) {
    for (const zone of Object.values(layout.zones)) {
      for (const tab of zone.tabs) {
        if (tab.kind === 'extension' && matches(tab.id)) {
          appStoreActions.closeChatDockTab(session, tab.id)
        }
      }
    }
  }
}
export function ExtensionTabServices(): null {
  const confirm = useConfirmationDialog()
  useEffect(() => {
    ask = confirm
    const stopLayoutSync = syncExtensionTabLayouts()
    const guard = registerWindowCloseGuard(() =>
      confirmDiscard([...useDirty.getState().values()].reduce((n, ids) => n + ids.size, 0))
    )
    const actions = window.api.plugins?.onExtensionTabAction?.((action) => {
      const key = pluginPanelTabKey(action.extensionKey, action.id)
      if (action.instanceId) {
        const tab = live.get(action.instanceId)
        if (
          !tab ||
          tab.sessionKey !== action.sessionKey ||
          !tab.tabKey.startsWith(pluginPanelTabKey(action.extensionKey, ''))
        ) {
          return
        }
        if (action.type === 'dirty') {
          if (tab.tabKey === key) {
            setDirty(action.sessionKey, key, action.dirty)
          }
          return
        }
        if (!tab.visible()) {
          return
        }
      } else if (action.type !== 'open' || extensionTabTargetSessionKey() !== action.sessionKey) {
        return
      }
      openExtensionTab(key, { sessionKey: action.sessionKey })
    })
    const removed = window.api.plugins?.onExtensionTabRemoved?.((extensionKey) =>
      removeTabs((key) => key.startsWith(pluginPanelTabKey(extensionKey, '')))
    )
    const catalog = usePluginPanelsStore.subscribe((current, previous) => {
      if (current.fetchStatus !== 'ready' || current.plugins === previous.plugins) {
        return
      }
      const known = new Set(current.plugins.flatMap((e) => e.panels.map((p) => String(p.tabKey))))
      const missing = new Set<string>()
      for (const entry of previous.plugins) {
        if (
          !current.plugins.some(
            (e) =>
              e.pluginKey === entry.pluginKey &&
              ['running', 'idle', 'restarting'].includes(e.status)
          )
        ) {
          continue
        }
        for (const p of entry.panels) {
          if (!known.has(p.tabKey)) {
            missing.add(p.tabKey)
          }
        }
      }
      if (missing.size) {
        removeTabs((key) => missing.has(key))
      }
    })
    const onLayout = subscribeAppStoreKeys(['chatDockLayoutBySessionId'], () => {
      const layouts = useAppStore.getState().chatDockLayoutBySessionId
      for (const [session, keys] of useDirty.getState()) {
        for (const key of keys) {
          if (!extensionTabZone(layouts[session], key)) {
            setDirty(session, key, false)
          }
        }
      }
    })
    return () => {
      ask = undefined
      stopLayoutSync()
      guard()
      actions?.()
      removed?.()
      catalog()
      onLayout()
    }
  }, [confirm])
  return null
}

export function confirmDiscardExtensionChanges(extensionKey: string): Promise<boolean> {
  const prefix = pluginPanelTabKey(extensionKey, '')
  return confirmDiscard(
    [...useDirty.getState().values()].reduce(
      (n, keys) => n + [...keys].filter((key) => key.startsWith(prefix)).length,
      0
    )
  )
}
export function confirmDiscardSessionChanges(sessionKey: string): Promise<boolean> | null {
  const count = useDirty.getState().get(sessionKey)?.size ?? 0
  return count ? confirmDiscard(count) : null
}
export function clearDiscardedSession(sessionKey: string): void {
  const next = new Map(useDirty.getState())
  if (next.delete(sessionKey)) {
    useDirty.setState(next, true)
  }
}
