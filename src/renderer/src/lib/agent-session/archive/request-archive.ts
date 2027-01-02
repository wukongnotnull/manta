import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import type { ArchiveTarget } from './archive-session'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'

let prompt: ConfirmationDialogContextValue | undefined
export function registerArchivePrompt(confirm: ConfirmationDialogContextValue) {
  prompt = confirm
  return () => {
    if (prompt === confirm) {
      prompt = undefined
    }
  }
}
export function archivePrompt() {
  if (!prompt) {
    throw new Error('No active session surface')
  }
  return prompt
}
export async function requestArchive(
  target: ArchiveTarget,
  confirm?: ConfirmationDialogContextValue
) {
  try {
    const { archiveSession } = await import('./archive-session')
    return await archiveSession(target, confirm ?? archivePrompt())
  } catch {
    toast.error(
      translate(
        'sidebar.sessionArchive.closeFailed',
        'Could not close the session. Try archiving it again.'
      )
    )
    return undefined
  }
}
