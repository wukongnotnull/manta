import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import { readHostBots } from '@/lib/bot-catalog-snapshot'
import { readBotGroups } from '@/lib/bot-group-catalog-snapshot'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { BotsPageLocation } from '@/store/slices/ui/bots-page-location'
import type { BotsRowOpenBehavior } from '@/components/bots/bots-row-open-behavior'
import {
  openBotsPageBotChat,
  openBotsPageBotHome,
  openBotsPageGroupRoom,
  openBotsPageLocation,
  type BotsPageOpenResult
} from './bots-page-open'

/** What the detail area shows instead of the projection; the projection itself is derived from
 *  the backing workspace and needs no state. */
export type BotsPageDetailState =
  | { kind: 'idle' }
  | { kind: 'opening'; location: BotsPageLocation }
  | { kind: 'failed'; location: BotsPageLocation }
  | {
      kind: 'owned'
      location: BotsPageLocation
      windowKey: string | null
      scope: 'workspace' | 'tab'
    }
  | { kind: 'selected'; location: BotsPageLocation }

function locationOfBot(bot: Bot): BotsPageLocation {
  return { kind: 'bot-home', hostId: bot.hostId, botId: bot.id }
}

export function useBotsPageController(): {
  detail: BotsPageDetailState
  behavior: BotsRowOpenBehavior
  detailEntered: boolean
  leaveDetail: () => void
  retry: () => void
} {
  const [state, setState] = useState<BotsPageDetailState>({ kind: 'idle' })
  const [detailEntered, setDetailEntered] = useState(false)
  // A later click supersedes an earlier open still in flight; only the latest lands.
  const generation = useRef(0)
  const locationRequest = useAppStoreKey('botsPageLocationRequest')

  const openLocation = useCallback(
    (
      location: BotsPageLocation,
      open: () => Promise<BotsPageOpenResult>,
      options: { record: boolean; onSettled?: () => void }
    ): void => {
      generation.current += 1
      const mine = generation.current
      setDetailEntered(true)
      setState({ kind: 'opening', location })
      void open().then((result) => {
        if (mine !== generation.current) {
          return
        }
        if (result.outcome === 'opened') {
          setState({ kind: 'selected', location })
          if (options.record) {
            useAppStore.getState().recordBotsPageVisit(location)
          }
        } else if (result.outcome === 'owned') {
          setState({ kind: 'owned', location, windowKey: result.windowKey, scope: result.scope })
        } else {
          setState({ kind: 'failed', location })
        }
        options.onSettled?.()
      })
    },
    []
  )

  // A history replay's target opens like a row click, except the entry already exists.
  useEffect(() => {
    if (!locationRequest) {
      return
    }
    useAppStore.getState().setBotsPageLocationRequest(null)
    openLocation(
      locationRequest,
      () => openBotsPageLocation(locationRequest, resolveBot, resolveGroup),
      {
        record: false
      }
    )
  }, [locationRequest, openLocation])

  const behavior = useMemo<BotsRowOpenBehavior>(
    () => ({
      openBotRow(bot, _windowMarkerKey, onOpened) {
        openLocation(locationOfBot(bot), () => openBotsPageBotHome(bot), {
          record: true,
          onSettled: onOpened
        })
        return true
      },
      openBotChatRow(bot, chatId, origin) {
        const location: BotsPageLocation =
          origin === 'home'
            ? locationOfBot(bot)
            : { kind: 'bot-chat', hostId: bot.hostId, botId: bot.id, sessionId: chatId }
        openLocation(location, () => openBotsPageBotChat(bot, chatId, origin), { record: true })
      },
      openBotGroupRow(group, _windowMarkerKey, onOpened) {
        const location: BotsPageLocation = {
          kind: 'group-room',
          hostId: group.hostId,
          groupId: group.id,
          roomId: group.id
        }
        openLocation(location, () => openBotsPageGroupRoom(group), {
          record: true,
          onSettled: onOpened
        })
        return true
      }
    }),
    [openLocation]
  )

  const retry = useCallback((): void => {
    if (state.kind !== 'failed') {
      return
    }
    openLocation(
      state.location,
      () => openBotsPageLocation(state.location, resolveBot, resolveGroup),
      {
        record: false
      }
    )
  }, [state, openLocation])

  return {
    detail: state,
    behavior,
    detailEntered,
    leaveDetail: () => setDetailEntered(false),
    retry
  }
}

function resolveBot(hostId: BotsPageLocation['hostId'], botId: string): Bot | null {
  return readHostBots(hostId).find((bot) => bot.id === botId) ?? null
}

function resolveGroup(hostId: BotsPageLocation['hostId'], groupId: string): BotGroup | null {
  return readBotGroups().find((group) => group.hostId === hostId && group.id === groupId) ?? null
}
