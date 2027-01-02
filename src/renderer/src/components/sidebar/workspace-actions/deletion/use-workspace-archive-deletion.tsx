import { Checkbox } from '@/components/ui/checkbox'
import { deleteWorkspaceArchives } from '@/lib/agent-session/archive/delete-archive'
import {
  listArchivedSessions,
  type ArchivedSession
} from '@/lib/agent-session/archive/session-archive-store'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { useState, useCallback } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { WorktreeRemovalTarget } from '../../../../../../shared/worktree/removal/removal'

export function useWorkspaceArchiveDeletion(
  modalData: Record<string, unknown>,
  worktreeIds: string[]
) {
  const t = useTranslate()
  const notifyDeleted =
    typeof modalData.onDeleted === 'function'
      ? (modalData.onDeleted as (targets: WorktreeRemovalTarget[]) => void)
      : null
  const deleteChat = useDeleteOrcaChat()
  const [approvedArchives, setApprovedArchives] = useState<{
    modal: typeof modalData
    rows: ArchivedSession[]
  } | null>(null)
  const archives = approvedArchives?.modal === modalData ? approvedArchives.rows : null
  const onDeleted = useCallback(
    (targets: WorktreeRemovalTarget[]) => {
      notifyDeleted?.(targets)
      if (archives) {
        void deleteWorkspaceArchives(archives, targets, deleteChat)
      }
    },
    [notifyDeleted, archives, deleteChat]
  )
  const archiveOption = (disabled: boolean) => (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
      <Checkbox
        disabled={disabled}
        checked={!!archives}
        onCheckedChange={(value) =>
          setApprovedArchives(
            value === true
              ? {
                  modal: modalData,
                  rows: (listArchivedSessions() ?? []).filter((row) =>
                    worktreeIds.includes(row.worktreeId)
                  )
                }
              : null
          )
        }
      />
      {t(
        'sidebar.sessionArchive.deleteWithWorkspace',
        'Also delete archived sessions in the selected workspaces'
      )}
    </label>
  )
  return { onDeleted, archiveOption }
}
