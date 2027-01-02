import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import type { ArchivedSession } from './session-archive-store'
import { restoreArchivedSession } from './restore-archived-session'

export function notifyArchived(entries: ArchivedSession[], failed = 0) {
  if (!entries.length) {
    if (failed) {
      toast.error(
        translate('sidebar.sessionArchive.partial', 'Archived {{count}}, kept open {{failed}}', {
          count: 0,
          failed
        })
      )
    }
    return
  }
  const count = entries.length
  toast.success(
    failed
      ? translate('sidebar.sessionArchive.partial', 'Archived {{count}}, kept open {{failed}}', {
          count,
          failed
        })
      : count === 1
        ? translate('sidebar.sessionArchive.success', 'Session archived')
        : translate('sidebar.sessionArchive.many', 'Archived {{count}} sessions', { count }),
    {
      action: {
        label: translate('common.undo', 'Undo'),
        onClick: async () => {
          for (const entry of entries) {
            await restoreArchivedSession(entry)
          }
        }
      }
    }
  )
}

export function rememberArchived(entry: ArchivedSession) {
  if (!entry.automatic) {
    appStoreActions.rememberArchivedSession(entry)
  }
}
