import { toast } from 'sonner'
import { translate as t } from '@/i18n/i18n'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store'
import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { agentCliUpdateBusy } from '../../../../shared/agent-launch/installation/agent-cli-update-runs'
import { updateMenuHint, type UpdateMenuAction } from '../../../../shared/updater/update-menu'
import type { UpdateCheckOptions } from '../../../../shared/updater/update-status-types'

let pending = false

export function showUpdateDetails(): void {
  appStoreActions.setUpdateCardCollapsed(false)
  appStoreActions.openSettingsTarget({ pane: 'general', repoId: null, sectionId: 'general-about' })
  appStoreActions.openSettingsPage()
}

export async function guardedRestart(
  confirm: ConfirmationDialogContextValue | null,
  install: boolean
): Promise<boolean> {
  if (pending) {
    return false
  }
  pending = true
  const target = useAppStore.getState().retainedUpdateTarget
  try {
    const { assessWindowCloseRunningWork } =
      await import('@/components/terminal/tab-lifecycle/window-close-running-work')
    const work = await assessWindowCloseRunningWork({ isQuitting: false, restart: true })
    const { updateStatus: status, agentStatusByPaneKey } = useAppStore.getState()
    const downloading = status.state === 'downloading'
    const busy = work.kind !== 'none' || agentStatusByPaneKey.projection.hasActiveAgents()
    if (downloading || busy) {
      const ok = await confirm?.({
        title: downloading
          ? t('desktopUpdate.inProgress', 'Update in progress')
          : t('desktopUpdate.restartTitle', 'Restart Manta?'),
        description: [
          downloading &&
            t(
              'desktopUpdate.interrupt',
              'The download is at {{percent}}. Restarting may interrupt it.',
              { percent: updateMenuHint(status, '') }
            ),
          busy &&
            t('desktopUpdate.work', 'Restarting may interrupt active agents or terminal commands.')
        ]
          .filter(Boolean)
          .join(' '),
        cancelLabel:
          downloading && !busy
            ? t('desktopUpdate.continue', 'Continue downloading')
            : t('desktopUpdate.later', 'Restart later'),
        confirmLabel: install
          ? t('desktopUpdate.install', 'Restart and update')
          : t('desktopUpdate.anyway', 'Restart anyway'),
        initialFocus: 'cancel',
        ignoresOpeningGesture: true
      })
      if (!ok) {
        return false
      }
    }
    const current = useAppStore.getState()
    if (
      (install && target !== current.retainedUpdateTarget) ||
      (!install && !downloading && current.updateStatus.state === 'downloading')
    ) {
      showUpdateDetails()
      return false
    }
    if (install) {
      const runs = current.agentCliUpdates.get('')?.runs
      if (runs && Object.values(runs).some((run) => agentCliUpdateBusy({ run: run ?? null }))) {
        toast.info(t('desktopUpdate.wait', 'Wait for the agent tools to finish updating.'))
        return false
      }
      const result = await window.api.updater.quitAndInstall()
      if (!result.accepted) {
        toast.error(t('desktopUpdate.refused', 'Update cannot start. Check update details.'))
        showUpdateDetails()
        return false
      }
    } else {
      await window.api.app.restart()
    }
    return true
  } finally {
    pending = false
  }
}

export async function runDesktopUpdate(
  action: UpdateMenuAction,
  confirm: ConfirmationDialogContextValue,
  options?: UpdateCheckOptions
): Promise<void> {
  try {
    switch (action) {
      case 'checking':
      case 'downloading':
      case 'installing':
      case 'latest':
        return
      case 'details':
        showUpdateDetails()
        break
      case 'download':
      case 'retryDownload':
        await window.api.updater.download()
        break
      case 'install':
      case 'retryInstall':
        await guardedRestart(confirm, true)
        break
      case 'check':
      case 'retryCheck':
        await window.api.updater.check(options)
        break
    }
  } catch (error) {
    toast.error(t('desktopUpdate.failed', 'Update failed'), { description: String(error) })
  }
}
