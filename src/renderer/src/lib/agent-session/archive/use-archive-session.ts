import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import type { ArchiveTarget } from './archive-session'
import { requestArchive } from './request-archive'

export function useArchiveSession(target: ArchiveTarget): () => void {
  const confirm = useConfirmationDialog()
  return () => void requestArchive(target, confirm)
}
