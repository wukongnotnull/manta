import { useMemo, useSyncExternalStore } from 'react'
import { useShallow } from '@/store/shallow'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useDesktopSidebarFeed } from '@/components/sidebar/sidebar-feed/desktop-sidebar-feed'
import {
  overlaySidebarPendingLayer,
  readSidebarPendingLayer,
  subscribeSidebarPendingLayer
} from '@/components/sidebar/sidebar-feed/sidebar-pending-layer'
import {
  readEndedCreations,
  subscribeEndedCreations
} from '@/components/sidebar/sidebar-feed/sidebar-ended-creations'
import {
  readHiddenVmCheckouts,
  subscribeHiddenVmCheckouts,
  withoutHiddenVmCheckouts
} from '@/runtime/ephemeral-vm/vm-create-hidden-checkouts'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { EMPTY_SIDEBAR_FEED_DOMAINS } from '../../../../../../shared/sidebar-feed-client/sidebar-feed-snapshot'
import type { SidebarFeedDomains } from '../../../../../../shared/sidebar-list/feed/sidebar-feed-domains'
import type { WorktreeLineage } from '../../../../../../shared/worktree/lineage-types'
import { selectPendingWorktreeCreationKeys as creationKeys } from './pending-worktree-creation-keys'
import { withWindowCreations } from './window-worktree-creations'

export function useMainSidebarFeedDomains(
  repos: readonly Repo[],
  lineageById: Record<string, WorktreeLineage>
): SidebarFeedDomains {
  const feed = useDesktopSidebarFeed()
  const pending = useSyncExternalStore(subscribeSidebarPendingLayer, readSidebarPendingLayer)
  const endedCreationIds = useSyncExternalStore(subscribeEndedCreations, readEndedCreations)
  const hiddenVmCheckouts = useSyncExternalStore(subscribeHiddenVmCheckouts, readHiddenVmCheckouts)
  const pendingCreationKeys = useAppStoreKey('pendingWorktreeCreations', useShallow(creationKeys))
  const hiddenCreationKeys = useAppStoreKey(
    'pendingWorktreeCreations',
    useShallow((s) => creationKeys(s, 'hidden'))
  )
  return useMemo(
    () =>
      withWindowCreations(
        withoutHiddenVmCheckouts(
          overlaySidebarPendingLayer(feed?.domains ?? EMPTY_SIDEBAR_FEED_DOMAINS, pending, {
            repos,
            lineageById
          }),
          hiddenVmCheckouts
        ),
        pendingCreationKeys,
        endedCreationIds,
        hiddenCreationKeys
      ),
    [
      feed,
      pending,
      pendingCreationKeys,
      endedCreationIds,
      hiddenCreationKeys,
      hiddenVmCheckouts,
      repos,
      lineageById
    ]
  )
}
