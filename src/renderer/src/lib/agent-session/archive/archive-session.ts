import { toast } from 'sonner'
import { isBotChatTab } from '@/components/bots/bot-workspace'
import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { closeSessionWithExtensionTabs } from '@/components/native-chat/dock-zones/extension-session-close'
import { translate } from '@/i18n/i18n'
import { basename } from '@/lib/path'
import { useAppStore } from '@/store'
import { guardPinnedTabClose } from '@/store/slices/tabs/closing/pinned-tab-close-guard'
import { readStructuredChatTabName } from '@/runtime/native-chat/naming/structured-chat-tab-name'
import {
  structuredAgentSessionOwnerForTab,
  structuredAgentSessionTargetForHost
} from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { pendingSessionRetirement } from '@/runtime/native-chat/tab-retirement/structured-agent-session-host-tab-retirement'
import {
  afterPendingTab,
  isPendingTab
} from '@/runtime/workspace-layout/intents/layout-owner-pending-tabs'
import { isAgentSessionId } from '../../../../../shared/agent-session/identity/agent-session-id'
import { chatPaneKey } from '../../../../../shared/agent-session/view/chat-pane-address'
import { isPersonWorkspaceKey } from '../../../../../shared/workspace/identity/person-workspace-key'
import type { Tab } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { getStructuredAgentSessionLaunchLifecycle } from '../launch/structured-agent-session-launch-registry'
import { admitStructuredAgentSession } from '../structured-agent-session-busy'
import { workspaceTabs } from '../tab-identity/structured-chat-tab-index'
import {
  captureTerminalArchive,
  canResumeTerminal,
  closeArchivedTerminal,
  terminalArchiveNeedsConfirmation
} from './archived-terminal'
import {
  archiveKey,
  saveArchivedSession,
  withArchiveLock,
  type ArchivedSession
} from './session-archive-store'
import { restoreArchivedSession } from './restore-archived-session'

export type ArchiveTarget = {
  worktreeId: string
  tabId: string
  paneKey: string
  title?: string
  workspaceName?: string
}

function capture(target: ArchiveTarget) {
  const { worktreeId, tabId, paneKey } = target
  const state = useAppStore.getState()
  const tab = workspaceTabs(state.unifiedTabsByWorktree, worktreeId)?.find(
    (item) => item.id === tabId || (item.contentType === 'terminal' && item.entityId === tabId)
  )
  if (!tab || isPendingTab(tab.id) || isPersonWorkspaceKey(worktreeId)) {
    return null
  }
  const worktree = state.getKnownWorktreeById(worktreeId, tab.executionHostId)
  const common = {
    title:
      target.title?.trim() ||
      (tab.contentType === 'agent-session'
        ? readStructuredChatTabName(tab, state)
        : tab.customLabel || tab.label),
    workspaceName:
      target.workspaceName || worktree?.displayName || basename(worktree?.path ?? worktreeId),
    worktreeId,
    pinned: tab.isPinned === true,
    archivedAt: Date.now()
  }
  if (tab.contentType === 'agent-session') {
    const sessionId = tab.entityId
    const hostId = structuredAgentSessionOwnerForTab(state, tab)
    const lifecycle = getStructuredAgentSessionLaunchLifecycle(worktreeId, sessionId)
    if (
      !hostId ||
      !structuredAgentSessionTargetForHost(hostId) ||
      !isAgentSessionId(sessionId) ||
      chatPaneKey(sessionId) !== paneKey ||
      isBotChatTab(tab, state) ||
      (lifecycle && lifecycle !== 'published')
    ) {
      return null
    }
    return { tab, entry: { ...common, kind: 'chat' as const, sessionId, hostId }, terminal: null }
  }
  if (tab.contentType !== 'terminal') {
    return null
  }
  const terminal = captureTerminalArchive(worktreeId, paneKey)
  if (!terminal || terminal.pane.tabId !== tab.entityId) {
    return null
  }
  const entry = { ...common, ...terminal.identity }
  return canResumeTerminal(entry) ? { tab, entry, terminal } : null
}

function confirmInterruption(confirm: ConfirmationDialogContextValue, signal?: AbortSignal) {
  return confirm({
    title: translate('sidebar.sessionArchive.confirmTitle', 'Archive this session?'),
    description: translate(
      'sidebar.sessionArchive.confirmBody',
      'Closing this session may stop ongoing work. Reopening it will not restart interrupted tasks.'
    ),
    confirmLabel: translate('sidebar.projectSessions.archiveSession', 'Archive'),
    initialFocus: 'cancel',
    signal
  })
}

async function closeChat(
  tab: Tab,
  entry: ArchivedSession,
  confirm: ConfirmationDialogContextValue,
  save: () => boolean
): Promise<boolean> {
  const owner = structuredAgentSessionTargetForHost(entry.hostId)
  if (!owner) {
    return false
  }
  let settlement: Promise<boolean> | undefined
  await admitStructuredAgentSession(tab.worktreeId, tab, 'archive', async (busy, attempt) => {
    if (busy && !(await confirmInterruption(confirm, attempt.signal))) {
      return
    }
    await closeSessionWithExtensionTabs(tab, {
      canClose: () => attempt.current() && (busy || !attempt.busy()) && save(),
      onClosed: () => {
        const retirement = pendingSessionRetirement(owner, tab.worktreeId, tab.entityId)
        const layout = new Promise<string | null>((resolve) => afterPendingTab(tab.id, resolve))
        // Closing retires the read owner, so its admission may finish before the host replies.
        settlement = Promise.all([layout, retirement]).then(
          ([dropped, retired]) => !!dropped && retired !== false
        )
      }
    })
  })
  return settlement ?? false
}

function unavailable(): void {
  toast.error(
    translate(
      'sidebar.sessionArchive.unavailable',
      'No reliable resume information is available yet. The tab was left open.'
    )
  )
}

export async function archiveSession(
  target: ArchiveTarget,
  confirm: ConfirmationDialogContextValue
): Promise<void> {
  const original = capture(target)
  if (!original) {
    unavailable()
    return
  }
  await withArchiveLock(original.entry, () => archiveCaptured(target, original, confirm))
}

async function archiveCaptured(
  target: ArchiveTarget,
  original: NonNullable<ReturnType<typeof capture>>,
  confirm: ConfirmationDialogContextValue
): Promise<void> {
  const { entry, terminal, tab } = original
  const key = archiveKey(entry)
  let rollback: (() => void) | undefined
  let approved = false
  const save = (): boolean => {
    const live = capture(target)
    if (
      !live ||
      live.tab.id !== tab.id ||
      live.tab.createdAt !== tab.createdAt ||
      archiveKey(live.entry) !== key ||
      live.entry.pinned !== entry.pinned ||
      live.terminal?.split !== terminal?.split ||
      live.terminal?.ptyId !== terminal?.ptyId ||
      (live.terminal?.busy && !approved)
    ) {
      unavailable()
      return false
    }
    try {
      entry.archivedAt = Date.now()
      rollback = saveArchivedSession(entry)
      return true
    } catch {
      toast.error(
        translate(
          'sidebar.sessionArchive.saveFailed',
          'Could not save the archive. The session is still open.'
        )
      )
      return false
    }
  }
  if (
    entry.pinned &&
    !(await new Promise<boolean>((resolve) => {
      guardPinnedTabClose({
        isPinned: true,
        tabLabel: entry.title,
        onClose: () => resolve(true),
        onCancel: () => resolve(false)
      })
    }))
  ) {
    return
  }
  if (terminal && (await terminalArchiveNeedsConfirmation(terminal))) {
    approved = await confirmInterruption(confirm)
    if (!approved) {
      return
    }
  }
  const closed = terminal
    ? await closeArchivedTerminal(terminal, save)
    : await closeChat(tab, entry, confirm, save)
  if (!closed) {
    if (rollback) {
      rollback()
      toast.error(
        translate(
          'sidebar.sessionArchive.closeFailed',
          'Could not close the session. Try archiving it again.'
        )
      )
    }
    return
  }
  toast.success(translate('sidebar.sessionArchive.success', 'Session archived'), {
    action: {
      label: translate('common.undo', 'Undo'),
      onClick: () => void restoreArchivedSession(entry)
    }
  })
}
