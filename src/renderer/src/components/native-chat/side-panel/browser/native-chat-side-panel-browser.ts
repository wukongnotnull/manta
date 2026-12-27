import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { ORCA_BROWSER_BLANK_URL } from '../../../../../../shared/browser/browser-blank-page'
import type { BrowserWorkspace } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import { DRAFT_EMBEDDED_OWNER_SESSION_KEY } from '../../../../../../shared/native-chat/embedded-owner-session-key'
import { requestBrowserFocus } from '@/components/browser-pane/host-guest/input/browser-focus'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'

const EMBEDDED_IN = 'native-chat-side-panel' as const

export function isNativeChatSidePanelBrowser(
  workspace: Pick<BrowserWorkspace, 'embeddedIn'>
): boolean {
  return workspace.embeddedIn === EMBEDDED_IN
}

export type NativeChatEmbeddedBrowserOwner = {
  ownerTabId: string | null
  ownerSessionKey: string | null
}

const canRekey = (workspace: BrowserWorkspace): boolean =>
  workspace.embeddedOwnerSessionKey === undefined ||
  workspace.embeddedOwnerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY

export function selectNativeChatSidePanelBrowser(
  workspaces: readonly BrowserWorkspace[] | undefined,
  owner: NativeChatEmbeddedBrowserOwner
): BrowserWorkspace | null {
  const embedded = (workspaces ?? []).filter(isNativeChatSidePanelBrowser)
  if (owner.ownerSessionKey) {
    const exact = embedded.find((tab) => {
      if (tab.embeddedOwnerSessionKey !== owner.ownerSessionKey) {
        return false
      }
      return owner.ownerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY && owner.ownerTabId
        ? tab.embeddedOwnerTabId === owner.ownerTabId
        : true
    })
    if (exact) {
      return exact
    }
  }
  if (owner.ownerTabId) {
    return (
      embedded.find((tab) => tab.embeddedOwnerTabId === owner.ownerTabId && canRekey(tab)) ?? null
    )
  }
  return null
}

export function ensureNativeChatSidePanelBrowser(
  worktreeId: string,
  owner: NativeChatEmbeddedBrowserOwner
): BrowserWorkspace {
  const existing = selectNativeChatSidePanelBrowser(
    useAppStore.getState().browserTabsByWorktree[worktreeId],
    owner
  )
  if (existing) {
    if (
      owner.ownerSessionKey &&
      (existing.embeddedOwnerSessionKey !== owner.ownerSessionKey ||
        (owner.ownerTabId && existing.embeddedOwnerTabId !== owner.ownerTabId)) &&
      (existing.embeddedOwnerSessionKey === owner.ownerSessionKey || canRekey(existing))
    ) {
      appStoreActions.claimEmbeddedBrowserTabOwner(
        existing.id,
        owner.ownerTabId,
        owner.ownerSessionKey
      )
    }
    return existing
  }
  return appStoreActions.createEmbeddedBrowserTab(worktreeId, ORCA_BROWSER_BLANK_URL, undefined, {
    ownerTabId: owner.ownerTabId,
    ownerSessionKey: owner.ownerSessionKey
  })
}

function embeddedBrowserRows(owner?: NativeChatEmbeddedBrowserOwner): BrowserWorkspace[] {
  if (!owner) {
    return ownWorkspaceValues(useAppStore.getState().browserTabsByWorktree).flatMap((workspaces) =>
      workspaces.filter(isNativeChatSidePanelBrowser)
    )
  }
  return ownWorkspaceValues(useAppStore.getState().browserTabsByWorktree).flatMap((workspaces) => {
    const row = selectNativeChatSidePanelBrowser(workspaces, owner)
    return row ? [row] : []
  })
}

export function navigateNativeChatSidePanelBrowser(
  worktreeId: string,
  owner: NativeChatEmbeddedBrowserOwner,
  url: string
): boolean {
  const browser = ensureNativeChatSidePanelBrowser(worktreeId, owner)
  const pageId = browser.activePageId ?? browser.pageIds?.[0]
  if (!pageId) {
    return false
  }
  appStoreActions.setBrowserPageUrl(pageId, url)
  requestBrowserFocus({ pageId, target: 'webview' })
  return true
}

export function closeNativeChatSidePanelBrowsers(owner?: NativeChatEmbeddedBrowserOwner): void {
  for (const workspace of embeddedBrowserRows(owner)) {
    appStoreActions.closeBrowserTab(workspace.id, { reason: 'cleanup' })
  }
}
