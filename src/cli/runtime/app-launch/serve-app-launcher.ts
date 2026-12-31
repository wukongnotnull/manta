import { delimiter, dirname, isAbsolute, join, relative } from 'node:path'
import { RuntimeClientError } from '../connection/types'
import { resolveLaunchUserDataPath } from '../profile/launch-user-data-path'
import { appImageEphemeralRootOf } from '../../../shared/desktop-distribution/appimage/appimage-ephemeral-root'
import { isRunnableCommand } from '../../../shared/shell/command-resolution/cli-fs-reads'

/** A remote server’s Node-based CLI cannot start a local app server. */
export function canStartOrcaServer(env: NodeJS.ProcessEnv): boolean {
  const override = env.ORCA_APP_EXECUTABLE
  return (
    (typeof override === 'string' && override.trim().length > 0) || env.ELECTRON_RUN_AS_NODE === '1'
  )
}

const NOT_AN_APP_CLI =
  "This `manta` command isn't running from an installed Manta app. On a host Manta reaches over SSH, it belongs to that connection's server and can't start one of its own."

export function serverOnlyServeMessage(): string {
  return `${NOT_AN_APP_CLI} Install the Manta app on this machine and run \`manta serve\` from a plain login shell, or set ORCA_APP_EXECUTABLE to the Manta app executable.`
}

function serverOnlyServiceInstallMessage(): string {
  return `Could not find the installed Manta app's \`manta\` command on PATH. ${NOT_AN_APP_CLI} Install the Manta app on this machine, then run \`manta serve service install\` from a plain login shell so the service uses the app's own profile, or pass --command <absolute path to the app's manta>.`
}

function isVersionScopedDir(dir: string, userData: string): boolean {
  const inside = relative(userData, dir)
  return (
    inside === '' ||
    (!inside.startsWith('..') && !isAbsolute(inside)) ||
    dir.includes('orcad-artifacts') ||
    appImageEphemeralRootOf(dir) !== null
  )
}

/** PATH for a persisted service: entries tied to one Orca version or AppImage launch are gone by its next start. */
export function resolveServicePath(env: NodeJS.ProcessEnv): string {
  const userData = resolveLaunchUserDataPath(env)
  const durable = (env.PATH ?? '')
    .split(delimiter)
    .filter((dir) => isAbsolute(dir) && !isVersionScopedDir(dir, userData))
  return durable.length > 0 ? durable.join(delimiter) : '/usr/bin:/bin'
}

/** The stable launcher on PATH: a version-specific executable would vanish with the next update. */
export function resolveServiceCommand(
  explicit: string | null,
  deps: { platform: NodeJS.Platform; env: NodeJS.ProcessEnv }
): string {
  const isExecutable = (path: string): boolean => isRunnableCommand(deps.platform, path)
  const userData = resolveLaunchUserDataPath(deps.env)
  if (explicit) {
    if (!isAbsolute(explicit) || !isExecutable(explicit)) {
      throw new RuntimeClientError(
        'invalid_argument',
        `--command must be an absolute path to an executable file: ${explicit}`
      )
    }
    if (isVersionScopedDir(dirname(explicit), userData)) {
      throw new RuntimeClientError(
        'invalid_argument',
        `--command points at a launcher tied to one Manta version, which the next update replaces: ${explicit}. Pass the installed Manta app's \`manta\` instead.`
      )
    }
    return explicit
  }
  const directories = (deps.env.PATH ?? '')
    .split(delimiter)
    .filter((dir) => isAbsolute(dir) && !isVersionScopedDir(dir, userData))
  // Older Linux installs use orca-ide. Never run the system screen reader.
  for (const name of ['manta', deps.platform === 'linux' ? 'orca-ide' : 'orca']) {
    for (const dir of directories) {
      const candidate = join(dir, name)
      if (isExecutable(candidate)) {
        return candidate
      }
    }
  }
  throw new RuntimeClientError(
    'cli_not_found',
    canStartOrcaServer(deps.env)
      ? `Could not find the \`manta\` command on PATH. Install it from Manta Settings, or pass --command <absolute path>.`
      : serverOnlyServiceInstallMessage()
  )
}
