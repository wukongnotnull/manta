import type { UpdateStatus } from './update-status-types'

export function updateMenuAction(s: UpdateStatus, latest = false) {
  switch (s.state) {
    case 'idle':
      return 'check'
    case 'checking':
      return 'checking'
    case 'not-available':
      if (s.delayedUpdate || s.unsupportedSystemUpdate) {
        return 'details'
      }
      return latest && s.userInitiated ? 'latest' : 'check'
    case 'available':
      return s.externallyManaged ? 'details' : 'download'
    case 'downloading':
      return 'downloading'
    case 'downloaded':
      if (s.installing) {
        return 'installing'
      }
      return s.requiredByTeam || s.requiredByOrca || s.teamRestart ? 'details' : 'install'
    case 'error':
      if (
        s.installBlock ||
        s.installOnQuit ||
        s.recovery ||
        s.retryable === false ||
        s.requiredByTeam ||
        s.requiredByOrca
      ) {
        return 'details'
      }
      if (s.retryAction === 'install') {
        return 'retryInstall'
      }
      return s.failurePhase === 'download' ? 'retryDownload' : 'retryCheck'
  }
}

export type UpdateMenuAction = ReturnType<typeof updateMenuAction>

export function updateMenuLabel(
  action: UpdateMenuAction,
  t: (key: string, fallback: string) => string
): string {
  switch (action) {
    case 'check':
      return t('desktopUpdate.check', 'Check for Updates')
    case 'checking':
      return t('desktopUpdate.checking', 'Checking for updates…')
    case 'latest':
      return t('desktopUpdate.latest', 'Up to date')
    case 'download':
      return t('desktopUpdate.download', 'Download update')
    case 'downloading':
      return t('desktopUpdate.downloading', 'Downloading update')
    case 'install':
      return t('desktopUpdate.install', 'Restart and update')
    case 'installing':
      return t('desktopUpdate.installing', 'Installing…')
    case 'details':
      return t('desktopUpdate.details', 'View update details')
    case 'retryCheck':
      return t('desktopUpdate.retryCheck', 'Check again')
    case 'retryDownload':
      return t('desktopUpdate.retryDownload', 'Retry download')
    case 'retryInstall':
      return t('desktopUpdate.retryInstall', 'Retry installation')
  }
}

export function updateMenuBusy(action: UpdateMenuAction): boolean {
  return (
    action === 'checking' ||
    action === 'downloading' ||
    action === 'installing' ||
    action === 'latest'
  )
}

export function updateMenuHint(s: UpdateStatus, current: string): string {
  if (s.state === 'downloading') {
    return `${Math.round(Math.min(100, Math.max(0, s.percent)))}%`
  }
  const version = ('version' in s && s.version) || current
  return version ? `v${version.replace(/^v/, '')}` : ''
}
