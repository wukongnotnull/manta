import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import { isEmbeddedTerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-embedded'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { RUNNING_CLOSE_PROBE_TIMEOUT_MS } from '@/components/terminal/tab-lifecycle/terminal-close-ptys'
import { probePtyRunningWork } from '@/components/terminal/tab-lifecycle/pty-running-work-probe'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { collectEmbeddedTerminalLivePtyIds } from '@/store/terminals/sleep/embedded-terminal-sleep'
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

function embeddedTerminalRows(owner?: NativeChatEmbeddedTerminalOwner): TerminalTab[] {
  if (!owner) {
    return ownWorkspaceValues(useAppStore.getState().tabsByWorktree).flatMap((tabs) =>
      tabs.filter(isNativeChatSidePanelTerminal)
    )
  }
  return ownWorkspaceValues(useAppStore.getState().tabsByWorktree).flatMap((tabs) => {
    const row = selectNativeChatSidePanelTerminal(tabs, owner)
    return row ? [row] : []
  })
}

export function closeNativeChatSidePanelTerminals(args?: {
  owner?: NativeChatEmbeddedTerminalOwner
  ownerTabId?: string
  skipRunningProcessConfirm?: boolean
  onAllClosed?: () => void
  onCancel?: () => void
}): void {
  const owner =
    args?.owner ??
    (args?.ownerTabId ? { ownerTabId: args.ownerTabId, ownerSessionKey: null } : undefined)
  const rows = embeddedTerminalRows(owner)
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

function rowOwnedByClosedChat(tab: TerminalTab, owner: NativeChatEmbeddedTerminalOwner): boolean {
  if (owner.ownerSessionKey && tab.embeddedOwnerSessionKey === owner.ownerSessionKey) {
    return true
  }
  return Boolean(owner.ownerTabId && tab.embeddedOwnerTabId === owner.ownerTabId && canRekey(tab))
}

function embeddedTerminalRowById(tabId: string): TerminalTab | null {
  for (const tabs of ownWorkspaceValues(useAppStore.getState().tabsByWorktree)) {
    const row = tabs.find((tab) => tab.id === tabId && isNativeChatSidePanelTerminal(tab))
    if (row) {
      return row
    }
  }
  return null
}

function nativeChatSessionHasOpenView(sessionId: string): boolean {
  return ownWorkspaceValues(useAppStore.getState().unifiedTabsByWorktree ?? {}).some((tabs) =>
    tabs.some((tab) => tab.contentType === 'agent-session' && tab.entityId === sessionId)
  )
}

async function retireEmbeddedTerminalIfIdle(
  row: TerminalTab,
  args: {
    owner: NativeChatEmbeddedTerminalOwner
    sessionId?: string
    isSessionStillClosed?: () => boolean
  }
): Promise<void> {
  const ptyIds = collectEmbeddedTerminalLivePtyIds(useAppStore.getState(), row)
  if (ptyIds.length === 0) {
    return
  }
  const probes = await probePtyRunningWork(ptyIds, { timeoutMs: RUNNING_CLOSE_PROBE_TIMEOUT_MS })
  if (probes.some((probe) => probe.timedOut || probe.verdict !== 'exited')) {
    return
  }
  if (args.isSessionStillClosed && !args.isSessionStillClosed()) {
    return
  }
  if (args.sessionId && nativeChatSessionHasOpenView(args.sessionId)) {
    return
  }
  const current = embeddedTerminalRowById(row.id)
  if (!current || !rowOwnedByClosedChat(current, args.owner)) {
    return
  }
  try {
    await useAppStore.getState().retireIdleEmbeddedTerminalPtys(row.id, ptyIds)
  } catch (error) {
    if (!String(error).includes('embedded_terminal_binding_changed')) {
      console.warn('[native-chat-terminal] idle embedded terminal retirement failed', error)
    }
  }
}

/** Chat-view close parks only proven-idle shells; live or unverifiable work stays running. */
export async function retireNativeChatSidePanelTerminalsForClosedChat(args: {
  ownerTabId: string | null
  ownerSessionKey: string | null
  sessionId?: string
  isSessionStillClosed?: () => boolean
}): Promise<void> {
  const owner = { ownerTabId: args.ownerTabId, ownerSessionKey: args.ownerSessionKey }
  const rows = ownWorkspaceValues(useAppStore.getState().tabsByWorktree).flatMap((tabs) =>
    tabs.filter((tab) => isNativeChatSidePanelTerminal(tab) && rowOwnedByClosedChat(tab, owner))
  )
  await Promise.all(
    rows.map((row) =>
      retireEmbeddedTerminalIfIdle(row, {
        owner,
        ...(args.sessionId ? { sessionId: args.sessionId } : {}),
        ...(args.isSessionStillClosed ? { isSessionStillClosed: args.isSessionStillClosed } : {})
      })
    )
  )
}
