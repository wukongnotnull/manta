import { toast } from 'sonner'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { translate } from '@/i18n/i18n'
import type { ArchiveTarget } from './archive-session'

export function useArchiveSession(target: ArchiveTarget): () => void {
  const confirm = useConfirmationDialog()
  return () => {
    void import('./archive-session')
      .then(({ archiveSession }) => archiveSession(target, confirm))
      .catch(() =>
        toast.error(
          translate(
            'sidebar.sessionArchive.closeFailed',
            'Could not close the session. Try archiving it again.'
          )
        )
      )
  }
}
