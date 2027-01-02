import { isBotChatTab } from '@/components/bots/bot-workspace'
import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { chatPaneKey } from '../../../../../shared/agent-session/view/chat-pane-address'
import type { ArchivedSession } from './session-archive-store'
import { requestArchive } from './request-archive'
import { notifyArchived } from './archive-notices'
import { terminalTargets } from './terminal-targets'
import { archiveWholeTerminal } from './whole-terminal'
import { chatTabCloseAction } from '@/lib/workspace/tabs/close/chat-tab-close-action'

export async function tryArchiveBatch(
  worktreeId: string,
  select: () => string[],
  close: (ids: string[]) => void,
  confirm: ConfirmationDialogContextValue
) {
  const state = useAppStore.getState()
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const selection = select().map((id) => {
    const tab = tabs.find((t) => t.id === id || t.entityId === id)
    const skip = tab && (tab.isPinned || isBotChatTab(tab, state))
    const count =
      !tab || skip
        ? 0
        : tab.contentType === 'agent-session' && chatTabCloseAction(tab)
          ? 1
          : tab.contentType === 'terminal'
            ? terminalTargets(worktreeId, tab.entityId).length
            : 0
    return { id, tab, skip, count }
  })
  const archive = selection.reduce((n, row) => n + row.count, 0)
  if (!archive) {
    return false
  }
  const keep = selection.filter((row) => row.skip).length
  const ordinary = selection.filter((row) => !row.skip && !row.count).length
  if (
    !(await confirm({
      title: translate('sidebar.sessionArchive.bulkTitle', 'Archive selected sessions?'),
      description: translate(
        'sidebar.sessionArchive.bulkBody',
        'Archive {{archive}} sessions, close {{ordinary}} other tabs and keep {{keep}} protected tabs. Running work may be interrupted.',
        { archive, ordinary, keep }
      ),
      confirmLabel: translate('common.continue', 'Continue'),
      initialFocus: 'cancel'
    }))
  ) {
    return true
  }
  const completed: ArchivedSession[] = []
  let failed = 0
  const others: string[] = []
  for (const { id, tab, skip, count } of selection) {
    if (skip || !select().includes(id)) {
      continue
    }
    const live = useAppStore
      .getState()
      .unifiedTabsByWorktree[worktreeId]?.find((t) => t.id === tab?.id)
    if (
      tab &&
      (!live || live.createdAt !== tab.createdAt || live.isPinned || live.entityId !== tab.entityId)
    ) {
      continue
    }
    if (!count) {
      others.push(id)
      continue
    }
    if (!live) {
      continue
    }
    if (live.contentType === 'terminal') {
      const rows = await archiveWholeTerminal(worktreeId, live.entityId, true)
      completed.push(...rows)
      if (!rows.length) {
        failed += count
      }
    } else {
      const row = await requestArchive(
        { worktreeId, tabId: live.id, paneKey: chatPaneKey(live.entityId), bulk: true },
        confirm
      )
      if (row) {
        completed.push(row)
      } else if (
        useAppStore.getState().unifiedTabsByWorktree[worktreeId]?.some((t) => t.id === live.id)
      ) {
        failed++
      }
    }
  }
  if (others.length) {
    close(others.filter((id) => select().includes(id)))
  }
  notifyArchived(completed, failed)
  return true
}
