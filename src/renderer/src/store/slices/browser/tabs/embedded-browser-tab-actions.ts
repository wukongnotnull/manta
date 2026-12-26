import { queueKagiPrivateInitialNavigation } from '@/lib/kagi-private-initial-navigation'
import { createNonSecureContextUuid as createBrowserUuid } from '../../../../../../shared/identifiers/non-secure-context-uuid'
import { assertManagedBrowserMaterializationAllowed } from '@/lib/workspace/creation/surface-policy/client-creation-action-policy'
import { buildBrowserPage, buildWorkspaceFromPage } from '../pages/browser-page-records'
import { getBrowserSessionProfileHostId } from '../hosts/browser-host-state'
import { resolveNewBrowserTabProfile } from '../profiles/browser-new-tab-profile'
import { admitBrowserPageMount } from '@/components/browser-pane/host-guest/retention/browser-page-mount-admission'
import type { BrowserSlice, BrowserSliceGet, BrowserSliceSet } from '../browser-slice-contract'
import {
  replaceRecordEntries,
  replaceTabBuckets
} from '../../../record-transitions/keyed-record-transitions'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'

function patchEmbeddedBrowserRows(
  current: Pick<BrowserSlice, 'browserPagesByWorkspace' | 'browserTabsByWorktree'>,
  worktreeId: string,
  tabs: BrowserSlice['browserTabsByWorktree'][string],
  page?: BrowserSlice['browserPagesByWorkspace'][string][number]
): {
  browserTabsByWorktree: BrowserSlice['browserTabsByWorktree']
  browserPagesByWorkspace?: BrowserSlice['browserPagesByWorkspace']
} {
  return {
    browserTabsByWorktree: replaceTabBuckets(current.browserTabsByWorktree, [[worktreeId, tabs]]),
    ...(page
      ? {
          browserPagesByWorkspace: replaceRecordEntries(current.browserPagesByWorkspace, [
            [page.workspaceId, [page]]
          ])
        }
      : {})
  }
}

export function createEmbeddedBrowserTabActions(
  set: BrowserSliceSet,
  get: BrowserSliceGet
): Pick<BrowserSlice, 'claimEmbeddedBrowserTabOwner' | 'createEmbeddedBrowserTab'> {
  return {
    createEmbeddedBrowserTab: (worktreeId, url, title, options) => {
      assertManagedBrowserMaterializationAllowed(get(), null)
      const workspaceId = createBrowserUuid()
      const page = buildBrowserPage(workspaceId, worktreeId, url, title, null)
      queueKagiPrivateInitialNavigation(page.id, url)
      const { sessionProfileId, sessionPartition } = resolveNewBrowserTabProfile(
        get(),
        worktreeId,
        getBrowserSessionProfileHostId(get(), worktreeId, null)
      )
      const browserTab = {
        ...buildWorkspaceFromPage(
          workspaceId,
          worktreeId,
          page,
          [page.id],
          sessionProfileId,
          sessionPartition
        ),
        embeddedIn: 'native-chat-side-panel' as const,
        ...(options?.ownerTabId ? { embeddedOwnerTabId: options.ownerTabId } : {}),
        ...(options?.ownerSessionKey ? { embeddedOwnerSessionKey: options.ownerSessionKey } : {})
      }
      admitBrowserPageMount(page.id)
      set((current) =>
        patchEmbeddedBrowserRows(
          current,
          worktreeId,
          [...(current.browserTabsByWorktree[worktreeId] ?? []), browserTab],
          page
        )
      )
      return browserTab
    },
    claimEmbeddedBrowserTabOwner: (workspaceId, ownerTabId, ownerSessionKey) => {
      set((current) => {
        for (const [worktreeId, tabs] of ownWorkspaceEntries(current.browserTabsByWorktree)) {
          const index = tabs.findIndex(
            (tab) =>
              tab.id === workspaceId &&
              tab.embeddedIn === 'native-chat-side-panel' &&
              (tab.embeddedOwnerSessionKey !== ownerSessionKey ||
                (ownerTabId !== null && tab.embeddedOwnerTabId !== ownerTabId))
          )
          if (index === -1) {
            continue
          }
          const nextTabs = [...tabs]
          nextTabs[index] = {
            ...tabs[index],
            ...(ownerTabId ? { embeddedOwnerTabId: ownerTabId } : {}),
            embeddedOwnerSessionKey: ownerSessionKey
          }
          return patchEmbeddedBrowserRows(current, worktreeId, nextTabs)
        }
        return current
      })
    }
  }
}
