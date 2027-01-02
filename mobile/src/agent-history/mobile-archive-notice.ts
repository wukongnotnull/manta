import type { MobileSessionContentCreateActionsModel } from '../session/use-mobile-session-content-create-actions'
import { removeArchiveTombstones } from '../session/tabs/mobile-tab-archive'
import type { ArchiveRecord } from '../../../src/shared/agent-session/session-archive'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { translate } from '../i18n/mobile-i18n'
import type { ToastContent } from '../components/feedback/toast-content'
import { mobileArchive, archivedHistoryRow } from './mobile-session-archive'
import { openMobileStructuredSession } from '../session/native-chat/agent-session/open-mobile-structured-session'
import {
  resumeHistoryTerminal,
  createMobileAiVaultResumeMutationId
} from './resume-history-terminal'
import { createMobileAiVaultResumeMutationRegistry } from './ai-vault-resume-launch'

function mobileArchiveNotice(
  client: RpcClient,
  rows: ArchiveRecord[],
  failed: number,
  refresh: () => Promise<void>,
  failure: (message: string) => void
): ToastContent {
  const count = rows.length
  const generation = client.getGeneration?.()
  const current = () => client.getGeneration?.() === generation && client.getState() === 'connected'
  const registry = createMobileAiVaultResumeMutationRegistry(createMobileAiVaultResumeMutationId)
  async function undo() {
    let missed = false
    for (const entry of rows) {
      try {
        if (!current() || !(await mobileArchive(client, { action: 'current', entry })).applied) {
          continue
        }
        if (entry.kind === 'chat') {
          const result = await openMobileStructuredSession({
            client,
            source: {
              kind: 'history',
              structuredSession: { workspaceId: entry.worktreeId, sessionId: entry.sessionId }
            },
            current
          })
          if (result.kind !== 'opened') {
            missed = true
            continue
          }
        } else {
          const session = archivedHistoryRow(entry, [])
          if (!session) {
            missed = true
            continue
          }
          await resumeHistoryTerminal(
            client,
            session,
            entry.worktreeId,
            [],
            () => {
              if (!current()) {
                throw new Error('Disconnected')
              }
            },
            registry
          )
        }
        await mobileArchive(client, { action: 'remove', entry })
      } catch {
        missed = true
      }
    }
    if (current()) {
      await refresh()
    }
    if (missed || !current()) {
      failure(translate('agentHistory.panel.resumeFailed', 'Failed to resume session.'))
    }
  }
  return {
    message: failed
      ? translate('session.archive.partial', 'Archived {{count}}, kept open {{failed}}', {
          count,
          failed
        })
      : count === 1
        ? translate('session.archive.success', 'Session archived')
        : translate('session.archive.many', 'Archived {{count}} sessions', { count }),
    action: count
      ? { label: translate('session.archive.undo', 'Undo'), onPress: () => void undo() }
      : undefined
  }
}

export function mobileCloseFeedback({
  showToast,
  client,
  closedTabTombstonesRef,
  fetchSessionTabs
}: MobileSessionContentCreateActionsModel) {
  // A refused or lost close keeps the tab, so say so rather than leave the tap unanswered.
  function showCloseFailed(code?: string) {
    showToast(
      code === 'runtime_unavailable'
        ? translate(
            'session.useCloseActions.closeFailedDesktopNotReady',
            "Couldn't close the tab. Manta on your computer is still loading. Try again in a moment."
          )
        : translate('session.useCloseActions.closeFailed', "Couldn't close the tab. Try again."),
      2400
    )
  }
  function reportArchive(rows: ArchiveRecord[], failed = 0) {
    if (!client || (!rows.length && !failed)) {
      return
    }
    showToast(
      mobileArchiveNotice(
        client,
        rows,
        failed,
        async () => {
          removeArchiveTombstones(rows, closedTabTombstonesRef.current)
          await fetchSessionTabs()
        },
        (message) => showToast(message, 2400)
      ),
      2400
    )
  }

  return { reportArchive, showCloseFailed }
}
