import { unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { CliInstallStatus } from '../../../shared/cli/cli-install-types'
import { LINUX_CLI_COMMAND_NAME } from '../packaged-assets/bundled-cli-launcher-path'
import { DEV_COMMAND_NAME } from './cli-install-constants'

export type CompatibilityAliasContext = {
  platform: NodeJS.Platform
  isPackaged: boolean
  commandPathOverride: string | null
  primaryCommandPath: string
  launcherPath: string
  installMethod: 'symlink' | 'wrapper'
  inspectSymlink: (commandPath: string, launcherPath: string) => Promise<CliInstallStatus>
  installSymlink: (status: CliInstallStatus) => Promise<void>
  removeSymlink: (commandPath: string) => Promise<void>
  inspectWindowsWrapper: (commandPath: string, launcherPath: string) => Promise<CliInstallStatus>
  installWindowsWrapper: (commandPath: string, launcherPath: string) => Promise<void>
}

export function resolveCompatibilityCommandPath(args: {
  platform: NodeJS.Platform
  isPackaged: boolean
  commandPathOverride: string | null
  primaryCommandPath: string
}): string | null {
  if (args.commandPathOverride) {
    return null
  }
  if (args.platform === 'darwin' || args.platform === 'linux') {
    const aliasName = !args.isPackaged
      ? DEV_COMMAND_NAME
      : args.platform === 'linux'
        ? LINUX_CLI_COMMAND_NAME
        : 'orca'
    const aliasPath = join(dirname(args.primaryCommandPath), aliasName)
    return aliasPath === args.primaryCommandPath ? null : aliasPath
  }
  if (args.platform === 'win32' && !args.isPackaged) {
    const aliasPath = join(dirname(args.primaryCommandPath), `${DEV_COMMAND_NAME}.cmd`)
    return aliasPath === args.primaryCommandPath ? null : aliasPath
  }
  return null
}

export async function syncCompatibilityAliasOnInstall(
  context: CompatibilityAliasContext
): Promise<void> {
  const aliasPath = resolveCompatibilityCommandPath(context)
  if (!aliasPath) {
    return
  }

  try {
    if (context.installMethod === 'symlink') {
      const aliasStatus = await context.inspectSymlink(aliasPath, context.launcherPath)
      // Never overwrite an unrelated user command or fail primary CLI registration.
      if (aliasStatus.state === 'installed' || aliasStatus.state === 'conflict') {
        return
      }
      await context.installSymlink(aliasStatus)
      return
    }

    const aliasStatus = await context.inspectWindowsWrapper(aliasPath, context.launcherPath)
    if (aliasStatus.state !== 'not_installed') {
      return
    }
    await context.installWindowsWrapper(aliasPath, context.launcherPath)
  } catch (error) {
    console.warn(
      `[cli] Could not register companion command at ${aliasPath}:`,
      error instanceof Error ? error.message : String(error)
    )
  }
}

export async function removeCompatibilityAliasOnRemove(
  context: CompatibilityAliasContext
): Promise<void> {
  const aliasPath = resolveCompatibilityCommandPath(context)
  if (!aliasPath) {
    return
  }

  try {
    if (context.installMethod === 'symlink') {
      const aliasStatus = await context.inspectSymlink(aliasPath, context.launcherPath)
      if (aliasStatus.state === 'installed' || aliasStatus.state === 'stale') {
        await context.removeSymlink(aliasPath)
      }
      return
    }

    const aliasStatus = await context.inspectWindowsWrapper(aliasPath, context.launcherPath)
    if (aliasStatus.state === 'installed') {
      await unlink(aliasPath)
    }
  } catch (error) {
    console.warn(
      `[cli] Could not remove companion command at ${aliasPath}:`,
      error instanceof Error ? error.message : String(error)
    )
  }
}
