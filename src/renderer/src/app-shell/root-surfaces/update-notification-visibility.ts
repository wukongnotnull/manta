import type { UpdateStatus } from '../../../../shared/updater/update-status-types'

export function shouldMountUpdateCardForStatus(status: UpdateStatus): boolean {
  if (status.state === 'idle') {
    return false
  }
  if (status.requiredByTeam || status.requiredByOrca || status.source) {
    return true
  }
  if (status.state === 'not-available') {
    return Boolean(status.userInitiated && status.unsupportedSystemUpdate)
  }
  return (
    status.state === 'error' ||
    (status.state === 'available' && !!status.externallyManaged) ||
    (status.state === 'downloaded' && !!status.teamRestart)
  )
}
