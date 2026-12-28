import React from 'react'
import { toast } from 'sonner'
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { updateBot } from '@/lib/bot-catalog'
import { useBotHostOffline } from '@/lib/bot-host-views'
import {
  getSidebarWorkspaceMarkerWindowKey,
  useWindowOwnershipIndex
} from '@/lib/workspace/ownership/window-ownership-index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useSharedBotHostOf } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { copyPathText } from '@/lib/clipboard/copy-path-text'
import { botErrorMessage } from './bot-presentation'
import { openBotSettings } from './bot-settings-open'
import { BotRowWindowMenuItems, type BotRowMenuKind } from './BotRowWindowMenuItems'
import { useBotGroupDelete } from './use-bot-group-delete'
import { useDeleteBot } from './use-delete-bot'
import { appStoreActions } from '@/store/actions'

export { BotRowWindowMenuItems, type BotRowMenuKind }

function BotSidebarRowMenuItems({
  workspaceId,
  hostId,
  isUnread,
  actionsDisabled = false,
  onRename,
  menuHeader = null,
  menuItems,
  menuFooter,
  kind = 'context'
}: {
  workspaceId: string
  hostId: ExecutionHostId
  isUnread: boolean
  actionsDisabled?: boolean
  onRename: () => void
  menuHeader?: React.ReactNode
  menuItems: React.ReactNode
  menuFooter: React.ReactNode
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const t = useTranslate()
  const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
  const setWorkspaceUnreadByUser = appStoreActions.setWorkspaceUnreadByUser
  const toggleUnread = (): void => setWorkspaceUnreadByUser(workspaceId, !isUnread, hostId)
  return (
    <>
      {menuHeader}
      <Item disabled={actionsDisabled} onSelect={onRename}>
        {t('bots.row.rename', 'Rename')}
      </Item>
      {menuItems}
      <Item disabled={actionsDisabled} onSelect={toggleUnread}>
        {isUnread ? t('bots.row.markRead', 'Mark Read') : t('bots.row.markUnread', 'Mark Unread')}
      </Item>
      <BotNotificationMuteMenuItem workspaceId={workspaceId} kind={kind} />
      {menuFooter}
    </>
  )
}

export function BotSidebarRowMenuContent({
  menuClassName = 'w-52',
  ...props
}: React.ComponentProps<typeof BotSidebarRowMenuItems> & {
  menuClassName?: string
}): React.JSX.Element {
  return (
    <ContextMenuContent className={menuClassName}>
      <BotSidebarRowMenuItems {...props} />
    </ContextMenuContent>
  )
}

export function BotRowMenuItems({
  bot,
  home,
  offline,
  onShare,
  kind = 'context'
}: {
  bot: Bot
  home: FolderWorkspace
  offline: boolean
  onShare?: () => void
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const t = useTranslate()
  const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
  const Separator = kind === 'dropdown' ? DropdownMenuSeparator : ContextMenuSeparator
  const run = (work: Promise<unknown>): void => {
    work.catch((error: unknown) => toast.error(botErrorMessage(error)))
  }
  return (
    <>
      <Item onSelect={() => openBotSettings(bot.id)}>
        {t('bots.row.settings', 'Bot settings…')}
      </Item>
      {onShare ? (
        <Item disabled={offline} onSelect={onShare}>
          {t('bots.row.share', 'Share…')}
        </Item>
      ) : null}
      <Item disabled={offline} onSelect={() => run(updateBot(bot, { paused: !bot.paused }))}>
        {bot.paused ? t('bots.row.resume', 'Resume bot') : t('bots.row.pause', 'Pause bot')}
      </Item>
      <Separator />
      <Item onSelect={() => void copyPathText(home.folderPath)}>
        {t('bots.row.copyPath', 'Copy Path')}
      </Item>
    </>
  )
}

export function BotRowMenuFooter({
  bot,
  offline,
  kind = 'context'
}: {
  bot: Bot
  offline: boolean
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const t = useTranslate()
  const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
  const Separator = kind === 'dropdown' ? DropdownMenuSeparator : ContextMenuSeparator
  const handleDelete = useDeleteBot(bot)
  return (
    <>
      <Separator />
      <Item variant="destructive" disabled={offline} onSelect={() => void handleDelete()}>
        {t('bots.row.delete', 'Delete bot')}
      </Item>
    </>
  )
}

/** Mounted inside ContextMenuContent or DropdownMenuContent so closed rows hold zero menu subscriptions. */
export function BotRowContextMenuBody({
  bot,
  home,
  windowKey,
  onRename,
  onShare,
  kind = 'context'
}: {
  bot: Bot
  home: FolderWorkspace
  windowKey: string | null
  onRename: () => void
  onShare?: () => void
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const offline = useBotHostOffline(bot.hostId)
  const shared = useSharedBotHostOf(bot.hostId) !== null
  return (
    <BotSidebarRowMenuItems
      workspaceId={folderWorkspaceKey(home.id)}
      hostId={bot.hostId}
      isUnread={home.isUnread && !offline}
      actionsDisabled={offline || shared}
      onRename={onRename}
      kind={kind}
      menuHeader={
        <BotRowWindowMenuItems
          bot={bot}
          home={home}
          windowKey={windowKey}
          offline={offline}
          kind={kind}
        />
      }
      menuItems={
        shared ? null : (
          <BotRowMenuItems bot={bot} home={home} offline={offline} onShare={onShare} kind={kind} />
        )
      }
      menuFooter={shared ? null : <BotRowMenuFooter bot={bot} offline={offline} kind={kind} />}
    />
  )
}

export function BotGroupContextMenuBody({
  group,
  home,
  windowKey,
  onRename,
  onManageMembers,
  onDelete,
  kind = 'context'
}: {
  group: BotGroup
  home: FolderWorkspace
  windowKey: string | null
  onRename: () => void
  onManageMembers: () => void
  onDelete?: () => void
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const t = useTranslate()
  const deleteGroup = useBotGroupDelete()
  const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
  const Separator = kind === 'dropdown' ? DropdownMenuSeparator : ContextMenuSeparator
  return (
    <BotSidebarRowMenuItems
      workspaceId={folderWorkspaceKey(home.id)}
      hostId={LOCAL_EXECUTION_HOST_ID}
      isUnread={home.isUnread}
      onRename={onRename}
      kind={kind}
      menuHeader={
        windowKey ? (
          <BotRowWindowMenuItems
            bot={group}
            home={home}
            windowKey={windowKey}
            offline={false}
            allowPopOut={false}
            kind={kind}
          />
        ) : null
      }
      menuItems={
        <Item onSelect={onManageMembers}>
          {t('bots.groups.manageMembersMenu', 'Manage members…')}
        </Item>
      }
      menuFooter={
        <>
          <Separator />
          <Item
            variant="destructive"
            onSelect={() => {
              if (onDelete) {
                onDelete()
              } else {
                void deleteGroup(group)
              }
            }}
          >
            {t('bots.groups.deleteGroupMenu', 'Delete group…')}
          </Item>
        </>
      }
    />
  )
}

/** The bot row's full context menu, shared by the expanded list, folded strip, and search results. */
export function BotRowContextMenuContent({
  bot,
  home,
  onRename
}: {
  bot: Bot
  home: FolderWorkspace
  onRename: () => void
}): React.JSX.Element {
  const windowKey = getSidebarWorkspaceMarkerWindowKey(
    folderWorkspaceKey(home.id),
    bot.hostId,
    useWindowOwnershipIndex()
  )
  return (
    <ContextMenuContent className={windowKey ? 'w-56' : 'w-52'}>
      <BotRowContextMenuBody bot={bot} home={home} windowKey={windowKey} onRename={onRename} />
    </ContextMenuContent>
  )
}

/** Mounted only while the context menu is open, so closed rows never subscribe to the mute map. */
function BotNotificationMuteMenuItem({
  workspaceId,
  kind = 'context'
}: {
  workspaceId: string
  kind?: BotRowMenuKind
}): React.JSX.Element {
  const t = useTranslate()
  const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
  const notificationsMuted = useAppStoreKey(
    'notificationsMutedByWorktree',
    (notificationsMutedByWorktree) => notificationsMutedByWorktree?.[workspaceId] === true
  )
  const toggleWorktreeNotificationsMuted = appStoreActions.toggleWorktreeNotificationsMuted
  return (
    <Item onSelect={() => toggleWorktreeNotificationsMuted(workspaceId)}>
      {notificationsMuted
        ? t(
            'auto.components.sidebar.WorktreeContextMenu.unmuteNotifications',
            'Unmute Notifications'
          )
        : t('auto.components.sidebar.WorktreeContextMenu.muteNotifications', 'Mute Notifications')}
    </Item>
  )
}
