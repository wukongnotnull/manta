import { useCallback } from 'react'
import { toast } from 'sonner'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { translate } from '@/i18n/i18n'
import type { ArchiveTarget } from './archive-session'

const loadArchiveSession = () => import('./archive-session')

export function useRequestSessionArchive(): (target: ArchiveTarget) => void {
  const confirm = useConfirmationDialog()
  return useCallback(
    (target: ArchiveTarget) => {
      void loadArchiveSession()
        .then(({ archiveSession }) => archiveSession(target, confirm))
        .catch(() =>
          toast.error(
            translate(
              'sidebar.sessionArchive.closeFailed',
              'Could not close the session. Try archiving it again.'
            )
          )
        )
    },
    [confirm]
  )
}

export function useArchiveSession(target: ArchiveTarget): () => void {
  const requestArchive = useRequestSessionArchive()
  return () => requestArchive(target)
}
