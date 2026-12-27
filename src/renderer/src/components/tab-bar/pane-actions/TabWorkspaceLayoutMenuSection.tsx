import {
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuItem,
  ContextMenuShortcut
} from '@/components/ui/context-menu'
import type { TabSplitDirection } from '../../../store/slices/tabs/tabs-slice-contract'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { canMoveTabToNewPaneColumn, moveTabToNewPaneColumn } from './tab-move-to-pane-column'
import { TabWindowMenuItems } from './TabWindowMenuItems'
import { useTabWindowMenuModel } from './tab-window-menu-model'

const PANE_COLUMN_DIRECTIONS: TabSplitDirection[] = ['right', 'left', 'down', 'up']

function paneColumnDirectionLabel(direction: TabSplitDirection, t: Translate = translate): string {
  switch (direction) {
    case 'right':
      return t('auto.components.tab.bar.TabWorkspaceLayoutMenuSection.right', 'Right')
    case 'left':
      return t('auto.components.tab.bar.TabWorkspaceLayoutMenuSection.left', 'Left')
    case 'down':
      return t('auto.components.tab.bar.TabWorkspaceLayoutMenuSection.down', 'Down')
    case 'up':
      return t('auto.components.tab.bar.TabWorkspaceLayoutMenuSection.up', 'Up')
  }
}

export function TabWorkspaceLayoutMenuSection({
  unifiedTabId,
  groupId,
  leadingSeparator = false,
  trailingSeparator = false,
  moveToSplitLabel,
  shortcutLabels
}: {
  unifiedTabId: string
  groupId: string
  leadingSeparator?: boolean
  trailingSeparator?: boolean
  moveToSplitLabel?: string
  shortcutLabels?: Partial<Record<TabSplitDirection, string>>
}): React.JSX.Element | null {
  const t = useTranslate()
  const canMoveToSplit = canMoveTabToNewPaneColumn(unifiedTabId, groupId)
  const windowModel = useTabWindowMenuModel({
    tabId: unifiedTabId,
    groupId,
    scope: 'tab'
  })
  const hasWindowItems =
    windowModel !== null && (windowModel.canMoveToNewWindow || windowModel.destinations.length > 0)
  if (!canMoveToSplit && !hasWindowItems) {
    return null
  }

  return (
    <>
      {leadingSeparator ? <ContextMenuSeparator /> : null}
      {canMoveToSplit ? (
        <ContextMenuSub>
          <ContextMenuSubTrigger className="[&>svg:last-child]:size-3.5">
            {moveToSplitLabel ??
              t(
                'auto.components.tab.bar.TabWorkspaceLayoutMenuSection.moveToPaneColumn',
                'Move Tab to Split'
              )}
          </ContextMenuSubTrigger>
          <ContextMenuSubContent
            animation="none"
            className="max-w-[calc(100vw-1rem)] whitespace-nowrap"
          >
            {PANE_COLUMN_DIRECTIONS.map((direction) => (
              <ContextMenuItem
                key={direction}
                onSelect={() => {
                  moveTabToNewPaneColumn({ unifiedTabId, groupId, direction })
                }}
              >
                {paneColumnDirectionLabel(direction, t)}
                {shortcutLabels?.[direction] ? (
                  <ContextMenuShortcut>{shortcutLabels[direction]}</ContextMenuShortcut>
                ) : null}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
      ) : null}
      {windowModel ? <TabWindowMenuItems model={windowModel} menuKind="context" /> : null}
      {trailingSeparator ? <ContextMenuSeparator /> : null}
    </>
  )
}
