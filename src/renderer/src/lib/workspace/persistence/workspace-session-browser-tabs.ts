import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { redactBrowserMetadata } from '../../../../../shared/browser/browser-metadata-redaction'
import { isEmbeddedBrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-embedded'
import { isPersistedEmbeddedOwnerSessionKey } from '../../../../../shared/native-chat/embedded-owner-session-key'
import type {
  BrowserPage,
  BrowserWorkspace
} from '../../../../../shared/browser/workspaces/browser-workspace-types'
import type { BrowserPageAnnotation } from '../../../../../shared/browser/element-grab/browser-grab-types'
import type { WorkspaceSessionState } from '../../../../../shared/workspace-session/workspace-session-state-types'
import type { RemoteBrowserPageHandle } from '../../../store/slices/browser/browser-slice-contract'

export function withoutUnpersistedEmbeddedBrowserPages(
  browserPagesByWorkspace: Record<string, BrowserPage[]>,
  browserTabsByWorktree: Record<string, BrowserWorkspace[]>
): Record<string, BrowserPage[]> {
  const unpersistedWorkspaceIds = new Set(
    ownWorkspaceValues(browserTabsByWorktree)
      .flat()
      .filter(
        (tab) =>
          isEmbeddedBrowserWorkspace(tab) &&
          !isPersistedEmbeddedOwnerSessionKey(tab.embeddedOwnerSessionKey)
      )
      .map((tab) => tab.id)
  )
  if (unpersistedWorkspaceIds.size === 0) {
    return browserPagesByWorkspace
  }
  return Object.fromEntries(
    Object.entries(browserPagesByWorkspace).filter(
      ([workspaceId]) => !unpersistedWorkspaceIds.has(workspaceId)
    )
  )
}

export function buildBrowserSessionData(
  browserTabsByWorktree: Record<string, BrowserWorkspace[]>,
  browserPagesByWorkspace: Record<string, BrowserPage[]>,
  activeBrowserTabIdByWorktree: Record<string, string | null>,
  remoteBrowserPageHandlesByPageId: Record<string, RemoteBrowserPageHandle>,
  browserAnnotationsByPageId: Record<string, BrowserPageAnnotation[]>
): Pick<
  WorkspaceSessionState,
  'browserTabsByWorktree' | 'browserPagesByWorkspace' | 'activeBrowserTabIdByWorktree'
> {
  return {
    // Why: guest webContents are recreated on restore, so persist only lightweight chrome state (loading reset to false).
    browserTabsByWorktree: buildPersistedBrowserTabsByWorktree(browserTabsByWorktree),
    browserPagesByWorkspace: buildPersistedBrowserPagesByWorkspace(
      withoutUnpersistedEmbeddedBrowserPages(browserPagesByWorkspace, browserTabsByWorktree),
      remoteBrowserPageHandlesByPageId,
      browserAnnotationsByPageId
    ),
    activeBrowserTabIdByWorktree
  }
}

export function persistedBrowserWorkspaceForSession(tab: BrowserWorkspace): BrowserWorkspace {
  const { embeddedOwnerTabId: _transientOwnerTabId, ...persisted } = redactBrowserMetadata(tab)
  void _transientOwnerTabId
  return { ...persisted, loading: false }
}

export function buildPersistedBrowserTabsByWorktree(
  browserTabsByWorktree: Record<string, BrowserWorkspace[]>
): WorkspaceSessionState['browserTabsByWorktree'] {
  return Object.fromEntries(
    Object.entries(browserTabsByWorktree).map(([worktreeId, tabs]) => [
      worktreeId,
      tabs.flatMap((tab) =>
        isEmbeddedBrowserWorkspace(tab) ? [] : [persistedBrowserWorkspaceForSession(tab)]
      )
    ])
  )
}

export function buildPersistedBrowserPagesByWorkspace(
  browserPagesByWorkspace: Record<string, BrowserPage[]>,
  remoteBrowserPageHandlesByPageId: Record<string, RemoteBrowserPageHandle>,
  browserAnnotationsByPageId: Record<string, BrowserPageAnnotation[]>
): WorkspaceSessionState['browserPagesByWorkspace'] {
  return Object.fromEntries(
    Object.entries(browserPagesByWorkspace).map(([workspaceId, pages]) => [
      workspaceId,
      pages.map(({ remoteBrowserPagePlacedHere: _stalePlacedHere, ...page }) => {
        // Placed-here is recomputed from the live handle; a stale saved flag must not outlive it.
        void _stalePlacedHere
        const annotations = browserAnnotationsByPageId[page.id]
        return {
          ...redactBrowserMetadata(page),
          loading: false,
          ...persistedRemoteBrowserPageIdentity(remoteBrowserPageHandlesByPageId[page.id]),
          ...(annotations?.length ? { annotations } : {})
        }
      })
    ])
  )
}

// Persist host page identity/client-hosted status before republished placement arrives; restored markers must survive a second quit too.
function persistedRemoteBrowserPageIdentity(
  handle: RemoteBrowserPageHandle | undefined
): Pick<
  BrowserPage,
  'remoteBrowserPageId' | 'remoteBrowserPageClientHosted' | 'remoteBrowserPagePlacedHere'
> {
  if (!handle) {
    return {}
  }
  const clientHosted = handle.placement?.kind === 'client' || handle.restoredClientHosted === true
  const placedHere = handle.placedHere === true
  return {
    remoteBrowserPageId: handle.remotePageId,
    ...(clientHosted ? { remoteBrowserPageClientHosted: true } : {}),
    ...(clientHosted && placedHere ? { remoteBrowserPagePlacedHere: true } : {})
  }
}
