import { toast } from 'sonner'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { useTranslate } from '@/i18n/use-translate'
import type { ArchiveTarget } from './archive-session'

const loadArchiveSession = () => import('./archive-session')

export function useArchiveSession(target: ArchiveTarget): () => void {
  const t = useTranslate()
  const confirm = useConfirmationDialog()
  return () => {
    void loadArchiveSession()
      .then(({ archiveSession }) => archiveSession(target, confirm))
      .catch(() =>
        toast.error(
          t(
            'sidebar.sessionArchive.closeFailed',
            'Could not close the session. Try archiving it again.'
          )
        )
      )
  }
}
