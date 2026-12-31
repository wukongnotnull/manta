import type { UpdateCheckOptions } from '../../shared/updater/update-status-types'
import { mainWindow } from '../window/app-window-registry'
import {
  updateMenuAction,
  updateMenuBusy,
  updateMenuHint,
  updateMenuLabel
} from '../../shared/updater/update-menu'
import { translateMain } from '../i18n/main-i18n'
import { getLoadedUpdateStatus, loadUpdaterService } from '../updater/updater-service-slot'
import { pendingUpdaterSetupRegistration } from '../updater/lifecycle/updater-setup-registration'

let currentVersion = ''
export function setDesktopMenuVersion(version: string): void {
  currentVersion = version
}

let lastProgress: string | undefined
let timer: ReturnType<typeof setTimeout> | undefined

export function desktopUpdateMenuItem() {
  const status = getLoadedUpdateStatus()
  const action = updateMenuAction(status, Boolean(timer))
  const hint = updateMenuHint(status, currentVersion)
  return {
    label: [updateMenuLabel(action, translateMain), hint].filter(Boolean).join('  '),
    enabled: !pendingUpdaterSetupRegistration() && !updateMenuBusy(action)
  }
}

export function refreshDesktopUpdateMenus(refresh: () => void): void {
  clearTimeout(timer)
  timer = undefined
  const status = getLoadedUpdateStatus()
  const progress = status.state === 'downloading' ? updateMenuHint(status, '') : undefined
  if (progress && progress === lastProgress) {
    return
  }
  lastProgress = progress
  if (status.state === 'not-available' && status.userInitiated) {
    timer = setTimeout(() => {
      timer = undefined
      refresh()
    }, 3000)
  }
  refresh()
}

export function runUserInitiatedUpdateCheck(options?: UpdateCheckOptions): void {
  const status = getLoadedUpdateStatus()
  const action = updateMenuAction(status)
  if (updateMenuBusy(action)) {
    return
  }
  if (
    action !== 'check' &&
    action !== 'retryCheck' &&
    !options?.includePrerelease &&
    !options?.includePerfPrerelease &&
    !options?.localBuild
  ) {
    mainWindow()?.webContents.send(
      'updater:menuAction',
      action,
      'version' in status ? status.version : undefined
    )
    return
  }
  void import('../updater/lifecycle/main-window-updater')
    .then(({ ensureAutoUpdaterConfigured }) => ensureAutoUpdaterConfigured())
    .then(() => loadUpdaterService())
    .then((updaterService) => updaterService.checkForUpdatesFromMenu(options))
    .catch((error: unknown) => {
      console.warn('[updater] menu update check failed:', error)
    })
}
