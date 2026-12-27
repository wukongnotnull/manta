import { Code, Folder, Paperclip, Plug, Plus } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

/** The composer's + button: a menu for attachments, slash commands and plugins, after the prototype. */
export function NativeChatAttachButton({
  disabled,
  onAttach,
  onInsertSlash
}: {
  disabled?: boolean
  onAttach: () => void
  onInsertSlash?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('components.native-chat.composer.attach', 'Attach file')}
              disabled={disabled}
              className="pointer-coarse:size-11"
            >
              <Plus className="size-4" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {t('components.native-chat.composer.attachMenu', 'Add files, connectors, and more')}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-52"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DropdownMenuItem onSelect={onAttach}>
          <Paperclip className="size-3.5" />
          {t('components.native-chat.composer.addFilesOrPhotos', 'Add files or photos')}
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <Folder className="size-3.5" />
          {t('components.native-chat.composer.addFolder', 'Add folder')}
        </DropdownMenuItem>
        {onInsertSlash ? (
          <DropdownMenuItem onSelect={onInsertSlash}>
            <Code className="size-3.5" />
            {t('components.native-chat.composer.slashCommands', 'Slash commands')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => appStoreActions.openPluginsPage()}>
          <Plug className="size-3.5" />
          {t('components.native-chat.composer.pluginsMenuItem', 'Plugins')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
