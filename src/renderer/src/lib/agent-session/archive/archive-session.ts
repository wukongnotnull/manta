import { getStructuredAgentSessionStatusFeed } from '@/runtime/native-chat/status/structured-agent-session-status-feed'
import { readNativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import { structuredAgentSessionDraftScopeKey } from '@/components/native-chat/drafts/native-chat-draft-scope'
import { getStructuredAgentSessionPendingSends } from '@/components/native-chat/session/structured/delivery/structured-agent-session-pending-sends'
import { saveToHost, forgetArchive } from './host-archive-client'
import { notifyArchived, rememberArchived } from './archive-notices'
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
import { archiveKey, withArchiveLock, type ArchivedSession } from './session-archive-store'

export type ArchiveTarget = {
  worktreeId: string
  tabId: string
  paneKey: string
  title?: string
  workspaceName?: string
  bulk?: boolean
  confirmed?: boolean
}

export function capture(target: ArchiveTarget) {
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
    project: state.repos.find((repo) => repo.id === worktree?.repoId)?.displayName,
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
    const owner = structuredAgentSessionTargetForHost(hostId)
    const summary = owner
      ? getStructuredAgentSessionStatusFeed(owner).getSnapshot().get(sessionId)
      : undefined
    const draft = readNativeChatComposerDraft(structuredAgentSessionDraftScopeKey(sessionId))
    const empty =
      summary?.status === null &&
      !summary.latestPrompt &&
      !summary.hostExecutionOwned &&
      !draft.text &&
      !draft.images.length &&
      !getStructuredAgentSessionPendingSends(sessionId).length
    return {
      tab,
      entry: { ...common, kind: 'chat' as const, sessionId, hostId, agent: summary?.agent },
      terminal: null,
      empty
    }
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
  save: () => Promise<boolean>,
  valid: () => boolean,
  approved: boolean
): Promise<boolean> {
  const owner = structuredAgentSessionTargetForHost(entry.hostId)
  if (!owner) {
    return false
  }
  let settlement: Promise<boolean> | undefined
  await admitStructuredAgentSession(tab.worktreeId, tab, 'archive', async (busy, attempt) => {
    if (busy && !approved && !(await confirmInterruption(confirm, attempt.signal))) {
      return
    }
    if (!attempt.current() || !(await save())) {
      return
    }
    await closeSessionWithExtensionTabs(tab, {
      canClose: () => attempt.current() && (busy || !attempt.busy()) && valid(),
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
): Promise<ArchivedSession | undefined> {
  const original = capture(target)
  if (!original) {
    unavailable()
    return
  }
  if (target.bulk && original.entry.pinned) {
    return
  }
  return withArchiveLock(original.entry, () => archiveCaptured(target, original, confirm))
}

async function archiveCaptured(
  target: ArchiveTarget,
  original: NonNullable<ReturnType<typeof capture>>,
  confirm: ConfirmationDialogContextValue
): Promise<ArchivedSession | undefined> {
  const { entry, terminal, tab } = original
  const key = archiveKey(entry)
  let saved = false
  let approved =
    !!target.confirmed ||
    !!target.bulk ||
    useAppStore.getState().settings?.skipCloseTerminalWithRunningProcessConfirm === true
  const valid = () => {
    const live = capture(target)
    return (
      !!live &&
      live.tab.id === tab.id &&
      live.tab.createdAt === tab.createdAt &&
      archiveKey(live.entry) === key &&
      live.entry.pinned === entry.pinned &&
      live.terminal?.split === terminal?.split &&
      live.terminal?.ptyId === terminal?.ptyId &&
      (!live.terminal?.busy || approved) &&
      (!original.empty || live.empty === true)
    )
  }
  const save = async () => {
    if (!valid()) {
      unavailable()
      return false
    }
    if (original.empty) {
      return true
    }
    try {
      await saveToHost(entry)
      saved = true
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
    !(await new Promise<boolean>((resolve) =>
      guardPinnedTabClose({
        isPinned: true,
        tabLabel: entry.title,
        onClose: () => resolve(true),
        onCancel: () => resolve(false)
      })
    ))
  ) {
    return
  }
  if (terminal && !approved && (await terminalArchiveNeedsConfirmation(terminal))) {
    approved = await confirmInterruption(confirm)
    if (!approved) {
      return
    }
  }
  let closed = false
  try {
    closed = terminal
      ? (await save()) && (await closeArchivedTerminal(terminal, valid))
      : await closeChat(tab, entry, confirm, save, valid, approved || !!original.empty)
  } finally {
    if (!closed && saved) {
      await forgetArchive(entry)
      toast.error(
        translate(
          'sidebar.sessionArchive.closeFailed',
          'Could not close the session. Try archiving it again.'
        )
      )
    }
  }
  if (!closed || !saved) {
    return
  }
  rememberArchived(entry)
  if (!target.bulk) {
    notifyArchived([entry])
  }
  return entry
}
