import { useMemo } from 'react'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { resolvePluginPanelIcon } from '@/components/right-sidebar/plugin-panels/plugin-panel-activity-items'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import {
  installedPluginDisplayNames,
  isLivePlugin,
  usePluginListDerived
} from '@/store/plugins/catalog/plugin-contribution-catalog'
import type { PluginHostListEntry } from '../../../../../shared/plugins/plugin-list-entry'
import { NATIVE_CHAT_SIDE_PANEL_KINDS } from '../../../../../shared/native-chat/chat-dock-layout'
import { nativeChatSidePanelKindLabel } from '../side-panel/native-chat-side-panel-kinds'

export type ExtensionTabItem = {
  tabKey: string
  extensionKey: string
  extensionName: string
  title: string
  label: string
  name: string
  icon: ReturnType<typeof resolvePluginPanelIcon>
  iconKey: string
  available: boolean
  hasSettings: boolean
}

const identity = (entries: readonly PluginHostListEntry[]) => entries
const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

function extensionTabs(
  entries: readonly PluginHostListEntry[],
  t: Translate
): Map<string, ExtensionTabItem> {
  const items = new Map<string, ExtensionTabItem>()
  if (isWebClientLocation() || entries.length === 0) {
    return items
  }
  const names = installedPluginDisplayNames(entries, t)
  const titles = new Set(
    NATIVE_CHAT_SIDE_PANEL_KINDS.map((kind) => normalize(nativeChatSidePanelKindLabel(t, kind)))
  )
  const collisions = new Set<string>()
  const repeated = new Set<string>()
  for (const entry of entries) {
    const seen = new Set<string>()
    for (const tab of entry.panels) {
      const title = normalize(tab.title)
      if (titles.has(title)) {
        collisions.add(title)
      }
      if (seen.has(title)) {
        repeated.add(`${entry.pluginKey}/${title}`)
      }
      titles.add(title)
      seen.add(title)
    }
  }
  for (const entry of entries) {
    const extensionName = names.get(entry.pluginKey) ?? entry.pluginKey
    for (const tab of entry.panels) {
      const title = tab.title.trim() || tab.id
      const key = normalize(title)
      const label = repeated.has(`${entry.pluginKey}/${key}`)
        ? `${title} · ${extensionName} (${tab.id})`
        : collisions.has(key)
          ? `${title} · ${extensionName}`
          : title
      const publisher = entry.publisher
        ? t('extensionTabs.publisher', 'Publisher: {{publisher}}', { publisher: entry.publisher })
        : entry.pluginKey
      items.set(tab.tabKey, {
        tabKey: tab.tabKey,
        extensionName,
        extensionKey: entry.pluginKey,
        title,
        label,
        name: [
          repeated.has(`${entry.pluginKey}/${key}`) ? `${title} (${tab.id})` : title,
          ...(normalize(extensionName) === key ? [] : [extensionName]),
          publisher
        ].join(' · '),
        icon: resolvePluginPanelIcon(tab.icon, tab.iconPath),
        iconKey: tab.iconPath ? JSON.stringify(tab.iconPath) : (tab.icon ?? 'puzzle'),
        available: isLivePlugin(entry),
        hasSettings: entry.hasSettings === true
      })
    }
  }
  return items
}

export function useExtensionTabCatalog(): ReadonlyMap<string, ExtensionTabItem> {
  const entries = usePluginListDerived(identity)
  const t = useTranslate()
  return useMemo(() => extensionTabs(entries, t), [entries, t])
}

export function useAvailableExtensionTabs(): readonly ExtensionTabItem[] {
  const items = useExtensionTabCatalog()
  return useMemo(
    () =>
      Array.from(items.values())
        .filter((item) => item.available)
        .sort((a, b) => a.extensionName.localeCompare(b.extensionName)),
    [items]
  )
}
