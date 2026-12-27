import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { useTranslate } from '@/i18n/use-translate'
import { TabWorkspaceLayoutMenuSection } from '../pane-actions/TabWorkspaceLayoutMenuSection'
import { BrowserTabOpenExternallyItem } from './browser-tab-open-externally-item'

export function BrowserTabContextMenu({
  tab,
  unifiedTabId,
  groupId,
  isPinned,
  tabCount,
  showAudioControl,
  toggleAudioMutedLabel,
  onToggleAudioMuted,
  onDuplicate,
  onTogglePin,
  onClose,
  onCloseOthers,
  onOpenExternally
}: {
  tab: BrowserWorkspace
  unifiedTabId: string
  groupId: string
  isPinned: boolean
  tabCount: number
  showAudioControl: boolean
  toggleAudioMutedLabel: string
  onToggleAudioMuted: () => void
  onDuplicate?: () => void
  onTogglePin: () => void
  onClose: () => void
  onCloseOthers: () => void
  onOpenExternally: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <ContextMenuContent
      animation="none"
      className="min-w-[13rem] max-w-[calc(100vw-1rem)] whitespace-nowrap"
    >
      <TabWorkspaceLayoutMenuSection
        unifiedTabId={unifiedTabId}
        groupId={groupId}
        moveToSplitLabel={t('components.tab.bar.BrowserTab.moveToSplit', 'Move to split')}
      />
      <ContextMenuItem onSelect={onTogglePin}>
        {isPinned
          ? t('auto.components.tab.bar.BrowserTab.c5aaee8c39', 'Unpin')
          : t('auto.components.tab.bar.BrowserTab.911542656f', 'Pin')}
      </ContextMenuItem>
      {showAudioControl ? (
        <ContextMenuItem onSelect={onToggleAudioMuted}>{toggleAudioMutedLabel}</ContextMenuItem>
      ) : null}
      {onDuplicate ? (
        <ContextMenuItem onSelect={onDuplicate}>
          {t('auto.components.tab.bar.BrowserTab.5d6e89891f', 'Duplicate')}
        </ContextMenuItem>
      ) : null}
      <BrowserTabOpenExternallyItem tab={tab} onOpen={onOpenExternally} />
      <ContextMenuSeparator />
      <ContextMenuItem onSelect={onClose}>
        {t('auto.components.tab.bar.BrowserTab.1611a1324b', 'Close')}
      </ContextMenuItem>
      <ContextMenuItem onSelect={onCloseOthers} disabled={tabCount <= 1}>
        {t('components.tab.bar.BrowserTab.closeOthers', 'Close others')}
      </ContextMenuItem>
    </ContextMenuContent>
  )
}
