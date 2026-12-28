import React, { useId, useState } from 'react'
import { CaretDown as ChevronDown, DotsThree as Ellipsis, Plus } from '@phosphor-icons/react'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import StatusIndicator from '@/components/sidebar/workspace-card/surface/StatusIndicator'
import { REPO_HEADER_ACTION_BUTTON_CLASS } from '@/components/sidebar/worktree-list/rows/repo-header-action-button-class'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { getWorktreeStatusLabel } from '@/lib/workspace/activity/worktree-status'
import type { Bot } from '../../../../shared/bot-types'
import {
  botFoldLiveStatus,
  type BotWorkspaceLiveCounts
} from '../../../../shared/bots/bot-sidebar-workspaces'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import { BotRowContextMenuBody } from './BotRowContextMenu'

export type BotRowFold = {
  folded: boolean
  total: number
  counts: BotWorkspaceLiveCounts
  onToggle: () => void
}

/** Inline fold/unfold chevron beside the bot name, matching folder group headers. */
export function BotRowFoldButton({
  botName,
  fold,
  working
}: {
  botName: string
  fold: BotRowFold
  working: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const statusId = useId()
  const { folded, counts } = fold
  const live = folded ? botFoldLiveStatus(counts) : null
  const mark = live === 'permission' ? live : working ? 'working' : live
  const label = folded
    ? t('bots.chats.unfold', 'Unfold {{name}}', { name: botName })
    : t('bots.chats.fold', 'Fold {{name}}', { name: botName })
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      <button
        type="button"
        className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground/80 outline-none transition-[color,background-color,opacity] hover:bg-accent/50 hover:text-foreground focus-visible:shadow-control-focus"
        aria-label={label}
        aria-describedby={mark === 'working' ? statusId : undefined}
        aria-expanded={!folded}
        onClick={(event) => {
          event.stopPropagation()
          fold.onToggle()
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <ChevronDown
          className={cn(
            'size-3 transition-transform motion-reduce:transition-none',
            folded && '-rotate-90'
          )}
        />
      </button>
      {mark === 'working' ? (
        <span id={statusId} className="sr-only">
          {getWorktreeStatusLabel(mark)}
        </span>
      ) : null}
      {mark ? (
        <span className="flex items-center">
          <StatusIndicator status={mark} showTooltip={false} />
        </span>
      ) : null}
    </span>
  )
}

/** Trailing More (⋯) and New session (+) buttons on a bot row, matching folder group headers. */
export function BotRowHeaderActions({
  bot,
  home,
  windowKey,
  offline,
  onRename,
  onShare,
  onNewChat,
  onMenuOpenChange
}: {
  bot: Bot
  home: FolderWorkspace
  windowKey: string | null
  offline: boolean
  onRename: () => void
  onShare?: () => void
  onNewChat: () => void
  onMenuOpenChange?: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const hasOpened = useLatchedOpen(open)
  const moreLabel = t('sidebar.projectSessions.moreOptions', 'More options')
  const newChatLabel = t(
    'sidebar.projectSessions.newSessionForProject',
    'New session in {{value0}}',
    {
      value0: bot.name
    }
  )

  const handleOpenChange = (next: boolean): void => {
    setOpen(next)
    onMenuOpenChange?.(next)
  }

  return (
    <div
      className={cn(
        'flex shrink-0 items-center gap-0.5 self-center transition-opacity',
        'can-hover:opacity-0 group-hover/bot-row:opacity-100 group-focus-within/bot-row:opacity-100 has-[button[aria-expanded=true]]:opacity-100 has-[[data-state=open]]:opacity-100'
      )}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <DropdownMenu modal={false} open={open} onOpenChange={handleOpenChange}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className={REPO_HEADER_ACTION_BUTTON_CLASS}
                data-bot-row-more-menu=""
                aria-label={moreLabel}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => event.stopPropagation()}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <Ellipsis className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {moreLabel}
          </TooltipContent>
        </Tooltip>
        {hasOpened ? (
          <DropdownMenuContent
            align="end"
            className={windowKey ? 'w-56' : 'w-52'}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <BotRowContextMenuBody
              bot={bot}
              home={home}
              windowKey={windowKey}
              onRename={onRename}
              onShare={onShare}
              kind="dropdown"
            />
          </DropdownMenuContent>
        ) : null}
      </DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className={cn(
              REPO_HEADER_ACTION_BUTTON_CLASS,
              offline &&
                'cursor-not-allowed text-muted-foreground/60 hover:bg-transparent hover:text-muted-foreground/60'
            )}
            data-bot-row-new-chat=""
            aria-label={newChatLabel}
            aria-disabled={offline}
            onKeyDown={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              if (offline) {
                return
              }
              onNewChat()
            }}
          >
            <Plus className="size-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {newChatLabel}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
