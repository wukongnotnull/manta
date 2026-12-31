import { stat } from 'node:fs/promises'
import { join } from 'node:path'

// Why `orca-ide` on Linux: GNOME Orca ships /usr/bin/orca, so the CLI never claims that name.
export const LINUX_CLI_COMMAND_NAME = 'orca-ide'

// Keep path-only callers independent of cli-installer's Electron dependency.
export function getBundledLauncherPath(
  platform: NodeJS.Platform,
  resourcesPath: string
): string | null {
  if (platform === 'darwin') {
    return join(resourcesPath, 'bin', 'manta')
  }
  if (platform === 'linux') {
    return join(resourcesPath, 'bin', LINUX_CLI_COMMAND_NAME)
  }
  if (platform === 'win32') {
    return join(resourcesPath, 'bin', 'manta.exe')
  }
  return null
}

// Registration can encounter an older bundle that only shipped the legacy launcher.
export async function findBundledLauncherForRegistration(
  platform: NodeJS.Platform,
  resourcesPath: string
): Promise<string | null> {
  const primary = getBundledLauncherPath(platform, resourcesPath)
  if (!primary || (await stat(primary).catch(() => null))?.isFile()) {
    return primary
  }
  if (platform !== 'darwin' && platform !== 'win32') {
    return null
  }
  const legacy = join(resourcesPath, 'bin', platform === 'darwin' ? 'orca' : 'orca.exe')
  return (await stat(legacy).catch(() => null))?.isFile() ? legacy : null
}
