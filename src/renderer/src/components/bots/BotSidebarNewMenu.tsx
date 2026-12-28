import React from 'react'
import {
  Robot as BotIcon,
  Download,
  Layout as LayoutTemplate,
  Link as Link2,
  Plus,
  Users
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { openBotShareLink } from './sharing/bot-share-receive-open'
import { openBotTemplates } from './templates/bot-templates-open'

export function BotSidebarNewMenu({
  open,
  onOpenChange,
  canCreateGroup,
  hideNewGroupWhenUnavailable = false,
  onNewBot,
  onImport,
  onNewGroup
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  canCreateGroup: boolean
  hideNewGroupWhenUnavailable?: boolean
  onNewBot: () => void
  onImport: () => void
  onNewGroup: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const newBotLabel = t('bots.section.newBot', 'New bot')
  const newLabel = t('bots.section.new', 'New bot or group')
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="shrink-0"
              aria-label={newLabel}
            >
              <Plus className="size-3" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {newLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        side="bottom"
        align="start"
        sideOffset={6}
        className="min-w-[164px] rounded-[10px] p-1"
      >
        {/* New bot opens its dialog on click or Enter; hover or › shows the other ways to add one. */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger
            onClick={(event) => {
              event.preventDefault()
              onNewBot()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onNewBot()
              }
            }}
          >
            <BotIcon className="size-3.5" />
            {newBotLabel}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent sideOffset={8} className="min-w-[176px] rounded-[10px] p-1">
            <DropdownMenuItem onSelect={onNewBot}>
              <Plus className="size-3.5" />
              {t('bots.section.startFromScratch', 'Start from scratch')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => openBotTemplates()}>
              <LayoutTemplate className="size-3.5" />
              {t('bots.templates.browse', 'Browse templates')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openBotShareLink(null)}>
              <Link2 className="size-3.5" />
              {t('bots.share.receive.fromLinkMenu', 'From a link…')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onImport}>
              <Download className="size-3.5" />
              {t('bots.import.menu', 'Import from another app…')}
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {/* A group needs two bots to talk to each other. */}
        {hideNewGroupWhenUnavailable && !canCreateGroup ? null : (
          <DropdownMenuItem disabled={!canCreateGroup} onSelect={onNewGroup}>
            <Users className="size-3.5" />
            {t('bots.groups.newGroup', 'New group')}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
