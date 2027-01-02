import { useAppStore } from '@/store'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { archiveKey, type ArchivedSession } from './session-archive-store'
import { capture } from './archive-session'
import { terminalTargets } from './terminal-targets'
import { saveToHost, forgetArchive } from './host-archive-client'
import { notifyArchived, rememberArchived } from './archive-notices'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'

// Save every leaf before removing the whole terminal. A changed layout voids the consent.
export async function archiveWholeTerminal(worktreeId: string, tabId: string, bulk = false) {
  const original = useAppStore.getState().terminalLayoutsByTabId[tabId]
  const targets = terminalTargets(worktreeId, tabId)
  const saved: ArchivedSession[] = []
  let closed = false
  try {
    if (!targets.length) {
      return []
    }
    for (const target of targets) {
      const item = capture(target)
      if (!item?.terminal || (bulk && item.entry.pinned)) {
        throw new Error('Terminal changed')
      }
      await saveToHost(item.entry)
      saved.push(item.entry)
    }
    const valid = () => {
      const layout = useAppStore.getState().terminalLayoutsByTabId[tabId]
      return (
        layout?.root === original?.root &&
        JSON.stringify(layout?.ptyIdsByLeafId) === JSON.stringify(original?.ptyIdsByLeafId) &&
        targets.every((target, index) => {
          const live = capture(target)
          return (
            !!live &&
            live.entry.pinned === saved[index].pinned &&
            archiveKey(live.entry) === archiveKey(saved[index])
          )
        })
      )
    }
    closed = await new Promise<boolean>((resolve) =>
      closeTerminalTab(tabId, {
        reason: 'user',
        force: true,
        confirmedExtensionSession: bulk ? undefined : tabId,
        skipRunningProcessConfirm: true,
        captureRecentlyClosed: false,
        beforeClose: valid,
        onHostClose: resolve,
        onCancel: () => resolve(false)
      })
    )
    if (!closed) {
      return []
    }
    saved.forEach(rememberArchived)
    if (!bulk) {
      notifyArchived(saved)
    }
    return saved
  } catch {
    toast.error(
      translate(
        'sidebar.sessionArchive.saveFailed',
        'Could not save the archive. The session is still open.'
      )
    )
    return []
  } finally {
    if (!closed) {
      await Promise.allSettled(saved.map(forgetArchive))
    }
  }
}
