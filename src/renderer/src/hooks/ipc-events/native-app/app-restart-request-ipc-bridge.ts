import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { guardedRestart, runDesktopUpdate } from '@/app-shell/updates/desktop-update-actions'
import { useAppStore } from '@/store'
import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-client'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { translate } from '@/i18n/i18n'
import { updateMenuAction } from '../../../../../shared/updater/update-menu'
import { compareAppVersions } from '../../../../../shared/app-lifecycle/identity/app-version'
import { getReleaseNotesUrlForVersion } from '../../../../../shared/updater/release-channel'

function announceUpgrade(version: string): void {
  const key = 'manta.desktop.lastVersion'
  const previous = localStorage.getItem(key)
  localStorage.setItem(key, version)
  if (!previous || compareAppVersions(version, previous) <= 0) {
    return
  }
  toast.success(translate('desktopUpdate.updated', 'Updated to Manta v{{version}}', { version }), {
    action: {
      label: translate('desktopUpdate.notes', 'View release notes'),
      onClick: () => void openAppHttpLink(getReleaseNotesUrlForVersion(version))
    }
  })
}

export function useDesktopRestartRequests(languageReady: boolean): void {
  const confirm = useConfirmationDialog()
  useEffect(() => {
    if (!isMainWindow() || isPairedWebClientWindow()) {
      return
    }
    const stopRestart = window.api.app.onRestartRequested(() => {
      void guardedRestart(confirm, false).catch(console.error)
    })
    const stopUpdate = window.api.updater.onMenuAction?.((action, version) => {
      const status = useAppStore.getState().updateStatus
      if (
        action !== updateMenuAction(status) ||
        version !== ('version' in status ? status.version : undefined)
      ) {
        return
      }
      void runDesktopUpdate(action, confirm)
    })
    return () => {
      stopRestart()
      stopUpdate?.()
    }
  }, [confirm])
  useEffect(() => {
    if (languageReady && isMainWindow() && !isPairedWebClientWindow()) {
      void window.api.updater.getVersion().then(announceUpgrade).catch(console.warn)
    }
  }, [languageReady])
}
