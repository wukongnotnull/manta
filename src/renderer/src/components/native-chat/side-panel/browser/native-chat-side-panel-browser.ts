import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { ORCA_BROWSER_BLANK_URL } from '../../../../../../shared/browser/browser-blank-page'
import type { BrowserWorkspace } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'

const EMBEDDED_IN = 'native-chat-side-panel' as const

export function isNativeChatSidePanelBrowser(
  workspace: Pick<BrowserWorkspace, 'embeddedIn'>
): boolean {
  return workspace.embeddedIn === EMBEDDED_IN
}

export function ensureNativeChatSidePanelBrowser(worktreeId: string): BrowserWorkspace {
  const existing = (useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []).find(
    isNativeChatSidePanelBrowser
  )
  if (existing) {
    return existing
  }
  return appStoreActions.createEmbeddedBrowserTab(worktreeId, ORCA_BROWSER_BLANK_URL)
}

export function closeNativeChatSidePanelBrowsers(): void {
  for (const workspaces of ownWorkspaceValues(useAppStore.getState().browserTabsByWorktree)) {
    for (const workspace of workspaces) {
      if (isNativeChatSidePanelBrowser(workspace)) {
        appStoreActions.closeBrowserTab(workspace.id, { reason: 'cleanup' })
      }
    }
  }
}
