import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import { readHostBots } from '@/lib/bot-catalog-snapshot'
import { readBotGroups } from '@/lib/bot-group-catalog-snapshot'
import { useAppStore } from '@/store'
import type { BotsPageLocation } from '@/store/slices/ui/bots-page-location'
import type { BotsRowOpenBehavior } from '@/components/bots/bots-row-open-behavior'
import type { BotCreationReveal } from '@/components/bots/bot-creation-reveal'
import {
  openBotsPageBotChat,
  openBotsPageBotHome,
  openBotsPageGroupRoom,
  openBotsPageLocation,
  type BotsPageOpenResult
} from './bots-page-open'

// A later click supersedes an earlier open still in flight; only the latest lands. Module scope:
// the sidebar-hosted list and the page share one flight of opens per window.
let generation = 0

export function openBotsPageControlled(
  location: BotsPageLocation,
  open: () => Promise<BotsPageOpenResult>,
  options: { record: boolean; onSettled?: () => void }
): Promise<BotsPageOpenResult> {
  generation += 1
  const mine = generation
  const { setBotsPageDetail, setBotsPageDetailEntered } = useAppStore.getState()
  setBotsPageDetailEntered(true)
  setBotsPageDetail({ kind: 'opening', location })
  return open().then((result) => {
    if (mine === generation) {
      const state = useAppStore.getState()
      if (result.outcome === 'opened') {
        state.setBotsPageDetail({ kind: 'selected', location })
        if (options.record) {
          state.recordBotsPageVisit(location)
        }
      } else if (result.outcome === 'owned') {
        state.setBotsPageDetail({
          kind: 'owned',
          location,
          windowKey: result.windowKey,
          scope: result.scope
        })
      } else {
        state.setBotsPageDetail({ kind: 'failed', location })
      }
      options.onSettled?.()
    }
    return result
  })
}

function locationOfBot(bot: Bot): BotsPageLocation {
  return { kind: 'bot-home', hostId: bot.hostId, botId: bot.id }
}

function resolveBot(hostId: BotsPageLocation['hostId'], botId: string): Bot | null {
  return readHostBots(hostId).find((bot) => bot.id === botId) ?? null
}

function resolveGroup(hostId: BotsPageLocation['hostId'], groupId: string): BotGroup | null {
  return readBotGroups().find((group) => group.hostId === hostId && group.id === groupId) ?? null
}

export function reopenBotsPageLocation(
  location: BotsPageLocation,
  options: { record: boolean } = { record: false }
): Promise<BotsPageOpenResult> {
  return openBotsPageControlled(
    location,
    () => openBotsPageLocation(location, resolveBot, resolveGroup),
    options
  )
}

/** The row behavior everywhere: bot rows open the Home chat, chat rows their chat, group rows the
 *  main room — each a view-preserving open recorded into the page history. One singleton per
 *  window, shared by the sidebar section and the in-page master column. Every open first activates
 *  the Bots view, an idempotent no-op for rows already inside it. */
function activateThenOpen(
  location: BotsPageLocation,
  open: () => Promise<BotsPageOpenResult>,
  onSettled?: () => void
): void {
  useAppStore.getState().openBotsPage()
  void openBotsPageControlled(location, open, { record: true, onSettled })
}

export const botsPageRowOpenBehavior: BotsRowOpenBehavior = {
  openBotRow(bot, _windowMarkerKey, onOpened) {
    activateThenOpen(locationOfBot(bot), () => openBotsPageBotHome(bot), onOpened)
    return true
  },
  openBotChatRow(bot, chatId, origin) {
    const location: BotsPageLocation =
      origin === 'home'
        ? locationOfBot(bot)
        : { kind: 'bot-chat', hostId: bot.hostId, botId: bot.id, sessionId: chatId }
    activateThenOpen(location, () => openBotsPageBotChat(bot, chatId, origin))
  },
  openBotGroupRow(group, _windowMarkerKey, onOpened) {
    const location: BotsPageLocation = {
      kind: 'group-room',
      hostId: group.hostId,
      groupId: group.id,
      roomId: group.id
    }
    activateThenOpen(location, () => openBotsPageGroupRoom(group), onOpened)
    return true
  }
}

/** A creation lands like its row click: same view activation, same in-page open, same history entry. */
export const botsPageCreationReveal: BotCreationReveal = {
  bot: (bot) => {
    useAppStore.getState().openBotsPage()
    return openBotsPageControlled(locationOfBot(bot), () => openBotsPageBotHome(bot), {
      record: true
    }).then((result) => result.outcome === 'opened')
  },
  group: (group) => {
    useAppStore.getState().openBotsPage()
    return openBotsPageControlled(
      { kind: 'group-room', hostId: group.hostId, groupId: group.id, roomId: group.id },
      () => openBotsPageGroupRoom(group),
      { record: true }
    ).then(() => undefined)
  }
}
