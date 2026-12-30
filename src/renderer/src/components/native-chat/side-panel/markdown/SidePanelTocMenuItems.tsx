import type React from 'react'
import { CaretRight } from '@phosphor-icons/react'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import {
  resolveMarkdownTocPosition,
  type MarkdownTocPosition
} from '@/components/editor/markdown/navigation/markdown-toc-position'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'

export function SidePanelTocMenuItems({
  tocVisible,
  tocDisabled,
  onToggleToc
}: {
  tocVisible: boolean
  tocDisabled: boolean
  onToggleToc: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const tocPosition = useAppStoreKey('settings', (settings) =>
    resolveMarkdownTocPosition(settings?.markdownTocPosition)
  )

  const positionLabels: Record<MarkdownTocPosition, string> = {
    auto: t('components.native-chat.sidePanel.fileTreePositionAuto', 'Automatic'),
    left: t('components.native-chat.sidePanel.fileTreePositionLeft', 'Left'),
    right: t('components.native-chat.sidePanel.fileTreePositionRight', 'Right')
  }

  return (
    <>
      <DropdownMenuCheckboxItem
        checked={tocVisible && !tocDisabled}
        disabled={tocDisabled}
        onSelect={(event) => event.preventDefault()}
        onCheckedChange={onToggleToc}
      >
        <span>
          {t('components.native-chat.sidePanel.showTableOfContents', 'Show table of contents')}
        </span>
      </DropdownMenuCheckboxItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger hideChevron>
          <span>
            {t(
              'components.native-chat.sidePanel.tableOfContentsPosition',
              'Table of contents position'
            )}
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-4 text-muted-foreground">
            <span>{positionLabels[tocPosition]}</span>
            <CaretRight className="size-3" />
          </span>
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup
            value={tocPosition}
            onValueChange={(value) => {
              if (value === 'auto' || value === 'left' || value === 'right') {
                void appStoreActions.updateSettings({ markdownTocPosition: value })
              }
            }}
          >
            <DropdownMenuRadioItem value="auto">{positionLabels.auto}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="left">{positionLabels.left}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="right">{positionLabels.right}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </>
  )
}
