import { useCallback, useEffect } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { BotsPageDetailState } from '@/store/slices/ui/bots-page-detail-state'
import type { BotsRowOpenBehavior } from '@/components/bots/bots-row-open-behavior'
import type { BotCreationReveal } from '@/components/bots/bot-creation-reveal'
import {
  botsPageCreationReveal,
  botsPageRowOpenBehavior,
  reopenBotsPageLocation
} from './bots-page-open-controller'

/** The page's face of the shared open controller: detail state lives in the store so the
 *  sidebar-hosted list drives the same detail the page renders. */
export function useBotsPageController(): {
  detail: BotsPageDetailState
  behavior: BotsRowOpenBehavior
  creationReveal: BotCreationReveal
  detailEntered: boolean
  leaveDetail: () => void
  retry: () => void
} {
  const detail = useAppStoreKey('botsPageDetail')
  const detailEntered = useAppStoreKey('botsPageDetailEntered')
  const locationRequest = useAppStoreKey('botsPageLocationRequest')

  // A history replay's target opens like a row click, except the entry already exists.
  useEffect(() => {
    if (!locationRequest) {
      return
    }
    useAppStore.getState().setBotsPageLocationRequest(null)
    void reopenBotsPageLocation(locationRequest)
  }, [locationRequest])

  const leaveDetail = useCallback((): void => {
    useAppStore.getState().setBotsPageDetailEntered(false)
  }, [])

  const retry = useCallback((): void => {
    const current = useAppStore.getState().botsPageDetail
    if (current.kind === 'failed') {
      void reopenBotsPageLocation(current.location)
    }
  }, [])

  return {
    detail,
    behavior: botsPageRowOpenBehavior,
    creationReveal: botsPageCreationReveal,
    detailEntered,
    leaveDetail,
    retry
  }
}
