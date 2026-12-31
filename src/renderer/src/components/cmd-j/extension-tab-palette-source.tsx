import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { useExtensionTabTargetSessionKey } from '@/components/native-chat/dock-zones/extension-tab-target'
import {
  extensionTabZone,
  openExtensionTab
} from '@/components/native-chat/dock-zones/extension-tab-actions'
import { useAvailableExtensionTabs } from '@/components/native-chat/dock-zones/extension-tab-catalog'
import { dockZoneLabel } from '@/components/native-chat/dock-zones/dock-zone-label'
import {
  EXTENSION_TAB_PALETTE_SOURCE_ID,
  matchPaletteExtraFields,
  type PaletteExtraResult,
  type PaletteExtraSource
} from './palette-extra-results'

export function useExtensionTabPaletteSource({
  query,
  visible
}: {
  query: string
  visible: boolean
}): PaletteExtraSource | null {
  const t = useTranslate()
  const tabs = useAvailableExtensionTabs()
  const sessionKey = useExtensionTabTargetSessionKey(visible && tabs.length > 0)
  const layout = useAppStoreEntry('chatDockLayoutBySessionId', sessionKey)
  const results = useMemo((): PaletteExtraResult[] => {
    if (!sessionKey || !query.trim()) {
      return []
    }
    return tabs.flatMap((item, order): PaletteExtraResult[] => {
      const match = matchPaletteExtraFields(
        item.tabKey,
        [
          { id: 'title', text: item.title, role: 'primary' },
          { id: 'name', text: item.extensionName, role: 'secondary' },
          { id: 'key', text: item.extensionKey, role: 'secondary' }
        ],
        query
      )
      if (!match) {
        return []
      }
      const Icon = item.icon
      const zone = extensionTabZone(layout, item.tabKey)
      return [
        {
          id: item.tabKey,
          title: item.label,
          titleRanges: match.rangesByField.get('title') ?? [],
          rank: match.rank,
          qualityClass: match.qualityClass,
          lastActiveAt: null,
          order,
          leading: <Icon className="size-4" />,
          line:
            item.label === item.title && item.title !== item.extensionName
              ? item.extensionName
              : item.extensionKey,
          trailing: zone ? dockZoneLabel(t, zone) : undefined,
          onSelect: () => {
            openExtensionTab(item.tabKey, { sessionKey })
          }
        }
      ]
    })
  }, [sessionKey, query, tabs, layout, t])
  return useMemo(
    () =>
      sessionKey
        ? {
            id: EXTENSION_TAB_PALETTE_SOURCE_ID,
            sectionLabel: (translate) => translate('extensionTabs.group', 'Extension tabs'),
            emptyQueryCap: 0,
            typedPlacement: 'after-workspaces',
            leadsOnTie: false,
            results
          }
        : null,
    [sessionKey, results]
  )
}
