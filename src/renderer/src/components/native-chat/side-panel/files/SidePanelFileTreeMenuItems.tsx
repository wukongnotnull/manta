import type React from 'react'
import { CaretRight } from '@phosphor-icons/react'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { formatKeybindingList } from '../../../../../../shared/keybindings/formatting'
import {
  resolveSidePanelFileTreePosition,
  type SidePanelFileTreePosition
} from './native-chat-side-panel-files'

export function SidePanelFileTreeMenuItems({
  treeVisible,
  canCollapseAll,
  onToggleTree,
  onCollapseAll
}: {
  treeVisible: boolean
  canCollapseAll: boolean
  onToggleTree: () => void
  onCollapseAll: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const fileTreePosition = useAppStoreKey('settings', (settings) =>
    resolveSidePanelFileTreePosition(settings?.sidePanelFileTreePosition)
  )
  const toggleTreeShortcut = formatKeybindingList(['Mod+Shift+Y'], getShortcutPlatform())

  const positionLabels: Record<SidePanelFileTreePosition, string> = {
    auto: t('components.native-chat.sidePanel.fileTreePositionAuto', 'Automatic'),
    left: t('components.native-chat.sidePanel.fileTreePositionLeft', 'Left'),
    right: t('components.native-chat.sidePanel.fileTreePositionRight', 'Right')
  }

  return (
    <>
      <DropdownMenuCheckboxItem
        checked={treeVisible}
        onSelect={(event) => event.preventDefault()}
        onCheckedChange={onToggleTree}
      >
        <span>{t('components.native-chat.sidePanel.showFileTree', 'Show file tree')}</span>
        <DropdownMenuShortcut>{toggleTreeShortcut}</DropdownMenuShortcut>
      </DropdownMenuCheckboxItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger hideChevron>
          <span>
            {t('components.native-chat.sidePanel.fileTreePosition', 'File tree position')}
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-4 text-muted-foreground">
            <span>{positionLabels[fileTreePosition]}</span>
            <CaretRight className="size-3" />
          </span>
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup
            value={fileTreePosition}
            onValueChange={(value) => {
              if (value === 'auto' || value === 'left' || value === 'right') {
                void appStoreActions.updateSettings({ sidePanelFileTreePosition: value })
              }
            }}
          >
            <DropdownMenuRadioItem value="auto">{positionLabels.auto}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="left">{positionLabels.left}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="right">{positionLabels.right}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled={!canCollapseAll} onSelect={onCollapseAll}>
        {t('components.native-chat.sidePanel.collapseAllFolders', 'Collapse all folders')}
      </DropdownMenuItem>
    </>
  )
}
