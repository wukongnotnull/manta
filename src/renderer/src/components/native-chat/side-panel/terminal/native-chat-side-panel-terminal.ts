import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import { isEmbeddedTerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-embedded'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { DRAFT_EMBEDDED_OWNER_SESSION_KEY } from '../../../../../../shared/native-chat/embedded-owner-session-key'

export function isNativeChatSidePanelTerminal(tab: {
  embeddedIn?: TerminalTab['embeddedIn']
}): boolean {
  return isEmbeddedTerminalTab(tab)
}

export type NativeChatEmbeddedTerminalOwner = {
  ownerTabId: string | null
  ownerSessionKey: string | null
}

const canRekey = (tab: TerminalTab): boolean =>
  tab.embeddedOwnerSessionKey === undefined ||
  tab.embeddedOwnerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY

export function selectNativeChatSidePanelTerminal(
  tabs: readonly TerminalTab[] | undefined,
  owner: NativeChatEmbeddedTerminalOwner
): TerminalTab | null {
  const embedded = (tabs ?? []).filter(isNativeChatSidePanelTerminal)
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

export function ensureNativeChatSidePanelTerminal(
  worktreeId: string,
  startupCwd: string | null,
  owner: NativeChatEmbeddedTerminalOwner
): TerminalTab {
  const existing = selectNativeChatSidePanelTerminal(
    useAppStore.getState().tabsByWorktree[worktreeId],
    owner
  )
  if (existing) {
    if (
      owner.ownerSessionKey &&
      (existing.embeddedOwnerSessionKey !== owner.ownerSessionKey ||
        (owner.ownerTabId !== null && existing.embeddedOwnerTabId !== owner.ownerTabId)) &&
      (existing.embeddedOwnerSessionKey === owner.ownerSessionKey || canRekey(existing))
    ) {
      appStoreActions.claimEmbeddedTerminalTabOwner(
        existing.id,
        owner.ownerTabId,
        owner.ownerSessionKey
      )
    }
    return existing
  }
  return appStoreActions.createEmbeddedTerminalTab(worktreeId, {
    ...(startupCwd ? { startupCwd } : {}),
    ownerTabId: owner.ownerTabId,
    ownerSessionKey: owner.ownerSessionKey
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
