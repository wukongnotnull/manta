import { createContext, useContext } from 'react'
import { toast } from 'sonner'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { BotChatOrigin } from '../../../../shared/bots/bot-chat-tree'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import {
  focusWindowByKey,
  routeWorkspaceSelectionToOwner
} from '@/lib/workspace/ownership/window-ownership-client'
import { openBotGroup } from '@/lib/bot-group-catalog'
import { openBotHomeTab } from '@/lib/bot-home-open'
import { openBotFromSidebar } from './bot-sidebar-open'
import { openBotSession } from './bot-session-open'
import { botErrorText } from './bot-presentation'

/** How a bots list opens its rows. The default is the sidebar's behavior exactly; the Bots page
 *  provides an override that opens view-preserving in-page and shows cross-window ownership inline. */
export type BotsRowOpenBehavior = {
  /** A bot row opens its workspace; false when the open routed away and nothing opened here. */
  openBotRow: (bot: Bot, windowMarkerKey: string | null, onOpened: () => void) => boolean
  openBotChatRow: (bot: Bot, chatId: string, origin: BotChatOrigin) => void
  openBotGroupRow: (
    group: BotGroup,
    windowMarkerKey: string | null,
    onOpened: () => void
  ) => boolean
}

const sidebarBehavior: BotsRowOpenBehavior = {
  openBotRow(bot, windowMarkerKey, onOpened) {
    if (windowMarkerKey) {
      void focusWindowByKey(windowMarkerKey).catch((error: unknown) => {
        console.warn('[ownership] Focus bot window failed:', error)
      })
      return true
    }
    return openBotFromSidebar(bot, onOpened)
  },
  openBotChatRow(bot, chatId, origin) {
    if (origin === 'home') {
      void openBotHomeTab(bot)
    } else {
      openBotSession(bot, chatId)
    }
  },
  openBotGroupRow(group, windowMarkerKey, onOpened) {
    if (windowMarkerKey) {
      void focusWindowByKey(windowMarkerKey).catch(() => {})
      return true
    }
    // A search result carries no marker key, so the owned-workspace routing lives here for it;
    // a row never reaches it (its marker branch above answers for the same ownership state).
    if (routeWorkspaceSelectionToOwner(folderWorkspaceKey(group.folderWorkspaceId), group.hostId)) {
      return false
    }
    void openBotGroup(group)
      .then(onOpened)
      .catch((error: unknown) => toast.error(botErrorText(error)))
    return true
  }
}

const BotsRowOpenBehaviorContext = createContext<BotsRowOpenBehavior>(sidebarBehavior)

export function useBotsRowOpenBehavior(): BotsRowOpenBehavior {
  return useContext(BotsRowOpenBehaviorContext)
}

export const BotsRowOpenBehaviorProvider = BotsRowOpenBehaviorContext.Provider
