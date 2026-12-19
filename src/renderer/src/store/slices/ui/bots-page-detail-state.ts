import type { BotsPageLocation } from './bots-page-location'

/** What the Bots page detail area shows instead of the projection; the projection itself is
 *  derived from the backing workspace and needs no state. Lives in the store because the row
 *  click (sidebar-hosted list) and the detail render (page) happen in different subtrees. */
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
