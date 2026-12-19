import { createContext, useContext } from 'react'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'

/** How a bot or group created inside a bots list reveals. Undefined everywhere outside the Bots
 *  page, whose override opens view-preserving in-page and records the selection in history. */
export type BotCreationReveal = {
  /** The created bot's Home, opened; resolves false when it could not open. */
  bot?: (bot: Bot) => Promise<boolean>
  /** The created group's original room, opened. */
  group?: (group: BotGroup) => Promise<void>
}

const BotCreationRevealContext = createContext<BotCreationReveal>({})

export function useBotCreationReveal(): BotCreationReveal {
  return useContext(BotCreationRevealContext)
}

export const BotCreationRevealProvider = BotCreationRevealContext.Provider
