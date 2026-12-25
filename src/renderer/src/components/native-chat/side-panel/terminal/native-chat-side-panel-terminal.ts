import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import { isEmbeddedTerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-embedded'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'

export function isNativeChatSidePanelTerminal(tab: {
  embeddedIn?: TerminalTab['embeddedIn']
}): boolean {
  return isEmbeddedTerminalTab(tab)
}

export function selectNativeChatSidePanelTerminal(
  tabs: readonly TerminalTab[] | undefined,
  ownerTabId: string | null
): TerminalTab | null {
  const embedded = (tabs ?? []).filter(isNativeChatSidePanelTerminal)
  if (ownerTabId) {
    return (
      embedded.find((tab) => tab.embeddedOwnerTabId === ownerTabId) ??
      embedded.find((tab) => tab.embeddedOwnerTabId === undefined) ??
      null
    )
  }
  return embedded.find((tab) => tab.embeddedOwnerTabId === undefined) ?? null
}

export function ensureNativeChatSidePanelTerminal(
  worktreeId: string,
  startupCwd: string | null,
  ownerTabId: string | null
): TerminalTab {
  const existing = selectNativeChatSidePanelTerminal(
    useAppStore.getState().tabsByWorktree[worktreeId],
    ownerTabId
  )
  if (existing) {
    if (ownerTabId && existing.embeddedOwnerTabId === undefined) {
      appStoreActions.claimEmbeddedTerminalTabOwner(existing.id, ownerTabId)
    }
    return existing
  }
  return appStoreActions.createEmbeddedTerminalTab(worktreeId, {
    ...(startupCwd ? { startupCwd } : {}),
    ownerTabId
  })
}

function embeddedTerminalRows(ownerTabId?: string): TerminalTab[] {
  return ownWorkspaceValues(useAppStore.getState().tabsByWorktree).flatMap((tabs) =>
    tabs.filter(
      (tab) =>
        isNativeChatSidePanelTerminal(tab) &&
        (ownerTabId === undefined || tab.embeddedOwnerTabId === ownerTabId)
    )
  )
}

export function closeNativeChatSidePanelTerminals(args?: {
  ownerTabId?: string
  skipRunningProcessConfirm?: boolean
  onAllClosed?: () => void
  onCancel?: () => void
}): void {
  const rows = embeddedTerminalRows(args?.ownerTabId)
  if (rows.length === 0) {
    args?.onAllClosed?.()
    return
  }
  let remaining = rows.length
  let canceled = false
  let cancelReported = false
  const closed = (): void => {
    remaining -= 1
    if (remaining === 0 && !canceled) {
      args?.onAllClosed?.()
    }
  }
  const canceledClose = (): void => {
    canceled = true
    if (!cancelReported) {
      cancelReported = true
      args?.onCancel?.()
    }
  }
  for (const row of rows) {
    closeTerminalTab(row.id, {
      reason: 'user',
      ...(args?.skipRunningProcessConfirm ? { skipRunningProcessConfirm: true } : {}),
      onClosed: closed,
      onCancel: canceledClose
    })
  }
}
