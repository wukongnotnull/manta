import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { isAiVaultAgent } from '../../../../../shared/ai-vault/contracts/ai-vault-types'
import type { WorktreeRemovalTarget } from '../../../../../shared/worktree/removal/removal'
import type { useDeleteOrcaChat } from '../chat-deletion/orca-chat-delete'
import { forgetArchive, isCurrentOnHost } from './host-archive-client'
import { withArchiveLock, type ArchivedSession } from './session-archive-store'

export async function deleteArchiveLog(entry: ArchivedSession & { kind: 'terminal' }) {
  const filePath = entry.providerSession.transcriptPath
  if (!isAiVaultAgent(entry.agent) || !filePath) {
    throw new Error('No verified transcript')
  }
  const result = await window.api.aiVault.deleteSession({
    agent: entry.agent,
    sessionId: entry.providerSession.id,
    filePath,
    executionHostId: entry.hostId
  })
  if (result.outcome !== 'deleted') {
    throw new Error('Delete refused')
  }
  await forgetArchive(entry)
}

export async function deleteWorkspaceArchives(
  entries: ArchivedSession[],
  targets: WorktreeRemovalTarget[],
  deleteChat: ReturnType<typeof useDeleteOrcaChat>
) {
  let failed = false
  for (const entry of entries) {
    if (
      !targets.some(
        (target) =>
          target.id === entry.worktreeId && (target.executionHostId ?? 'local') === entry.hostId
      )
    ) {
      continue
    }
    try {
      await withArchiveLock(entry, async () => {
        if (!(await isCurrentOnHost(entry))) {
          return
        }
        if (entry.kind === 'chat') {
          if (
            !(await deleteChat({
              hostId: entry.hostId,
              sessionId: entry.sessionId,
              confirmedByWorkspaceDeletion: true
            }))
          ) {
            failed = true
          }
        } else {
          await deleteArchiveLog(entry)
        }
      })
    } catch {
      failed = true
    }
  }
  if (failed) {
    toast.error(
      translate(
        'sidebar.sessionArchive.cleanupFailed',
        'Some archived sessions could not be deleted. Their archive entries were kept.'
      )
    )
  }
}
