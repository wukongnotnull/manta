import { PuzzlePiece } from '@phosphor-icons/react'
import type { ExtensionTabItem } from './extension-tab-catalog'
import type { ComponentType } from 'react'
import { basename } from '@/lib/path'
import type { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel
} from '../side-panel/native-chat-side-panel-kinds'
import type { ChatDockTab } from './chat-dock-layout-state'
import type { NativeChatSidePanelTabFile } from './DockZoneTabButton'

export type DockZoneTabDisplayMode = 'full' | 'icons' | 'capsule'

export const DOCK_ZONE_ICON_TAB_WIDTH = 28
export const DOCK_ZONE_TAB_GAP = 4
export const DOCK_ZONE_COMPACT_ACTIVE_MIN = 104

export type DockZoneTabMeta = {
  icon: ComponentType<{ className?: string }>
  iconKey: string
  label: string
  name: string
  preview: boolean
  dirty: boolean
}

export function resolveDockZoneTabMeta(
  tab: ChatDockTab,
  file: NativeChatSidePanelTabFile | null,
  t: ReturnType<typeof useTranslate>,
  extensionTab?: ExtensionTabItem,
  extensionDirty = false
): DockZoneTabMeta {
  if (tab.kind === 'extension') {
    const label =
      extensionTab?.label ?? tab.id.split('/').at(-1) ?? t('extensionTabs.tab', 'Extension tab')
    return {
      icon: extensionTab?.icon ?? PuzzlePiece,
      iconKey: extensionTab?.iconKey ?? 'puzzle',
      label,
      name: extensionTab?.name ?? label,
      preview: false,
      dirty: extensionDirty
    }
  }
  const icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[tab.kind]
  const iconKey = tab.kind
  const label =
    tab.kind === 'files'
      ? nativeChatSidePanelKindLabel(t, tab.kind)
      : (file?.label ??
        (file?.path ? basename(file.path) : nativeChatSidePanelKindLabel(t, tab.kind)))
  const preview = false
  const dirty = file?.dirty === true
  return { icon, iconKey, label, name: label, preview, dirty }
}

/**
 * Two-stage responsive mode selector independent of which tab is active,
 * preventing layout jumps when switching between sibling tabs at a fixed width.
 */
export function resolveDockZoneTabDisplayMode({
  tabWidths,
  iconKeys,
  availableWidth
}: {
  tabWidths: readonly number[]
  iconKeys: readonly string[]
  availableWidth: number
}): DockZoneTabDisplayMode {
  const count = tabWidths.length
  if (count <= 1 || availableWidth <= 0) {
    return 'full'
  }
  const gapTotal = (count - 1) * DOCK_ZONE_TAB_GAP
  const fullRequired = tabWidths.reduce((sum, width) => sum + width, 0) + gapTotal
  if (fullRequired <= availableWidth) {
    return 'full'
  }

  // Skip icon-only stage when multiple inactive tabs would share an identical icon (e.g. multiple opened files).
  const hasAmbiguousIcons = count > 2 && new Set(iconKeys).size < count
  if (hasAmbiguousIcons) {
    return 'capsule'
  }

  const maxTabWidth = Math.max(...tabWidths)
  const activeBudget = Math.min(maxTabWidth, DOCK_ZONE_COMPACT_ACTIVE_MIN)
  const compactRequired = activeBudget + (count - 1) * DOCK_ZONE_ICON_TAB_WIDTH + gapTotal
  return compactRequired <= availableWidth ? 'icons' : 'capsule'
}
