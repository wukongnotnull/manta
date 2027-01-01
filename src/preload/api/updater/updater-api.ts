import type {
  InstallReadiness,
  LinuxPackageInstallInstructions,
  QuitAndInstallAdmission,
  ReleaseBuildListResult,
  UpdateCheckOptions,
  UpdateStatus
} from '../../../shared/updater/update-status-types'
import type { UpdateMenuAction } from '../../../shared/updater/update-menu'
import type { ReleaseChannel } from '../../../shared/updater/release-channel'

export type UpdaterApi = {
  getVersion: () => Promise<string>
  getStatus: () => Promise<UpdateStatus>
  /** Opening Help follows the desktop's background update preferences. */
  refreshIfStale?: () => Promise<void>
  check: (options?: UpdateCheckOptions) => Promise<void>
  download: () => Promise<void>
  quitAndInstall: () => Promise<QuitAndInstallAdmission>
  /** Desktop-only. Read-only preview of a manual restart for `expectedVersion`. */
  getInstallReadiness: (expectedVersion?: string) => Promise<InstallReadiness>
  dismissNudge: () => Promise<void>
  dismissAvailableUpdate: () => Promise<void>
  snoozeRequiredUpdate: () => Promise<void>
  /** Desktop-only. Rejects unless the current status carries `linux-package-install` recovery. */
  getLinuxPackageInstallInstructions: () => Promise<LinuxPackageInstallInstructions>
  /** Desktop-only. Reveals the revalidated cached package in the native file manager. */
  showLinuxPackage: () => Promise<void>
  /** Use force to bypass the cache only for an explicit refresh. */
  listBuilds: (
    channel: ReleaseChannel,
    options?: { force?: boolean }
  ) => Promise<ReleaseBuildListResult>

  onMenuAction?: (callback: (action: UpdateMenuAction, version?: string) => void) => () => void
  onStatus: (callback: (status: UpdateStatus) => void) => () => void
  onClearDismissal: (callback: () => void) => () => void
}
