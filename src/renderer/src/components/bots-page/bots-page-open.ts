import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { BotChatOrigin } from '../../../../shared/bots/bot-chat-tree'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import {
  isWorkspaceOwnedByThisWindow,
  ownerWindowKeyOfAgentSession,
  ownerWindowKeyOfWorkspace
} from '@/lib/workspace/ownership/window-ownership-client'
import { currentWindowKey } from '@/lib/workspace/ownership/window-ownership-identity'
import { openBotHomeTab } from '@/lib/bot-home-open'
import { openBotSession } from '@/components/bots/bot-session-open'
import { openBotGroup } from '@/lib/bot-group-catalog'
import type { BotsPageLocation } from '@/store/slices/ui/bots-page-location'

/** The page shows cross-window ownership inline instead of routing the open away. */
export type BotsPageOpenResult =
  | { outcome: 'opened' }
  | { outcome: 'owned'; windowKey: string | null; scope: 'workspace' | 'tab' }
  | { outcome: 'failed' }

function workspaceOwnerKey(workspaceKey: string, hostId: ExecutionHostId): string | null {
  return isWorkspaceOwnedByThisWindow(workspaceKey, hostId)
    ? null
    : ownerWindowKeyOfWorkspace(workspaceKey, hostId)
}

function chatTabOwnerKey(
  workspaceKey: string,
  sessionId: string,
  hostId: ExecutionHostId
): string | null {
  const owner = ownerWindowKeyOfAgentSession(workspaceKey, sessionId, hostId)
  return owner === currentWindowKey() ? null : owner
}

/** A bot row or Home chat row: the Home chat, view-preserving, unless another window owns it. */
export async function openBotsPageBotHome(bot: Bot): Promise<BotsPageOpenResult> {
  const workspaceKey = folderWorkspaceKey(bot.folderWorkspaceId)
  if (!isWorkspaceOwnedByThisWindow(workspaceKey, bot.hostId)) {
    return {
      outcome: 'owned',
      windowKey: workspaceOwnerKey(workspaceKey, bot.hostId),
      scope: 'workspace'
    }
  }
  if (bot.chatSessionId) {
    const tabOwner = chatTabOwnerKey(workspaceKey, bot.chatSessionId, bot.hostId)
    if (tabOwner !== null) {
      return { outcome: 'owned', windowKey: tabOwner, scope: 'tab' }
    }
  }
  const opened = await openBotHomeTab(bot, { preserveActiveView: true }).catch(() => false)
  return opened ? { outcome: 'opened' } : { outcome: 'failed' }
}

/** A side chat row: the chat view-preserving; a home-origin chat is the bot's Home. */
export async function openBotsPageBotChat(
  bot: Bot,
  chatId: string,
  origin: BotChatOrigin
): Promise<BotsPageOpenResult> {
  if (origin === 'home') {
    return openBotsPageBotHome(bot)
  }
  const workspaceKey = folderWorkspaceKey(bot.folderWorkspaceId)
  if (!isWorkspaceOwnedByThisWindow(workspaceKey, bot.hostId)) {
    return {
      outcome: 'owned',
      windowKey: workspaceOwnerKey(workspaceKey, bot.hostId),
      scope: 'workspace'
    }
  }
  const tabOwner = chatTabOwnerKey(workspaceKey, chatId, bot.hostId)
  if (tabOwner !== null) {
    return { outcome: 'owned', windowKey: tabOwner, scope: 'tab' }
  }
  const opened = await openBotSession(bot, chatId, undefined, { preserveActiveView: true }).catch(
    () => false
  )
  return opened ? { outcome: 'opened' } : { outcome: 'failed' }
}

/** A group row: its original room, view-preserving. */
export async function openBotsPageGroupRoom(group: BotGroup): Promise<BotsPageOpenResult> {
  const workspaceKey = folderWorkspaceKey(group.folderWorkspaceId)
  if (!isWorkspaceOwnedByThisWindow(workspaceKey, group.hostId)) {
    return {
      outcome: 'owned',
      windowKey: workspaceOwnerKey(workspaceKey, group.hostId),
      scope: 'workspace'
    }
  }
  const opened = await openBotGroup(group, undefined, { preserveActiveView: true })
    .then(() => true)
    .catch(() => false)
  return opened ? { outcome: 'opened' } : { outcome: 'failed' }
}

/** The same open a location names, for history replay. */
export async function openBotsPageLocation(
  location: BotsPageLocation,
  resolveBot: (hostId: ExecutionHostId, botId: string) => Bot | null,
  resolveGroup: (hostId: ExecutionHostId, groupId: string) => BotGroup | null
): Promise<BotsPageOpenResult> {
  if (location.kind === 'group-room') {
    const group = resolveGroup(location.hostId, location.groupId)
    return group ? openBotsPageGroupRoom(group) : { outcome: 'failed' }
  }
  const bot = resolveBot(location.hostId, location.botId)
  if (!bot) {
    return { outcome: 'failed' }
  }
  return location.kind === 'bot-home'
    ? openBotsPageBotHome(bot)
    : openBotsPageBotChat(bot, location.sessionId, 'side')
}
