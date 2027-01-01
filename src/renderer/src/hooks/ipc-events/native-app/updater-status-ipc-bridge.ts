import { toast } from 'sonner'
import type { UpdateStatus } from '../../../../../shared/updater/update-status-types'
import { translate } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '../../../store/index'

const AUTOMATIC_UPDATE_TOAST_ID = 'automatic-desktop-update'

function applyUpdaterStatus(status: UpdateStatus): void {
  const previous = useAppStore.getState().updateStatus
  appStoreActions.setUpdateStatus(status)
  if (status.automaticDownload && status.state === 'downloaded' && status.installing) {
    if (!previous.automaticDownload || previous.state !== 'downloaded' || !previous.installing) {
      toast.loading(
        translate('updates.automatic.installing', 'Installing Orca {{version}}…', {
          version: status.version
        }),
        {
          id: AUTOMATIC_UPDATE_TOAST_ID,
          description: translate('updates.automatic.restarting', 'Orca will restart automatically.')
        }
      )
    }
  } else if (previous.automaticDownload) {
    toast.dismiss(AUTOMATIC_UPDATE_TOAST_ID)
  }
}

export function registerUpdaterStatusIpcBridge(unsubs: (() => void)[]): void {
  let acceptSnapshot = true
  const unsubscribe = window.api.updater.onStatus((status) => {
    acceptSnapshot = false
    applyUpdaterStatus(status)
  })
  unsubs.push(() => {
    acceptSnapshot = false
    unsubscribe()
  })
  void window.api.updater
    .getStatus()
    .then((status) => {
      if (acceptSnapshot) {
        applyUpdaterStatus(status)
      }
    })
    .catch(console.warn)
  unsubs.push(
    window.api.updater.onClearDismissal(() => {
      appStoreActions.clearDismissedUpdateVersion()
    })
  )
}
