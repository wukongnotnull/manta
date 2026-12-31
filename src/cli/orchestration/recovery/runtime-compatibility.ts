import { basename } from 'node:path'
import { RuntimeClientError } from '../../runtime/connection/types'

// A packaged launcher and a shared tool process publish ORCA_CLI_COMMAND as their executable's path.
type CompatibilityCliCommand = 'orca' | 'orca-ide' | 'orca-dev' | 'manta' | 'manta-dev'

function compatibilityCommand(raw: string | undefined): CompatibilityCliCommand | undefined {
  const name = basename((raw ?? '').trim().replaceAll('\\', '/'))
    .replace(/\.(exe|cmd)$/i, '')
    .toLowerCase()
  return name === 'orca' ||
    name === 'orca-ide' ||
    name === 'orca-dev' ||
    name === 'manta' ||
    name === 'manta-dev'
    ? name
    : undefined
}

export function resolveCompatibilityCliCommand(): CompatibilityCliCommand {
  return compatibilityCommand(process.env.ORCA_CLI_COMMAND) ?? resolveInvokedCliCommand()
}

export function resolvePackagedWindowsCompatibilityCommand():
  | 'orca'
  | 'orca-ide'
  | 'manta'
  | undefined {
  if (process.env.ORCA_WINDOWS_PACKAGED_CLI_LAUNCHER !== '1') {
    return undefined
  }
  const command = compatibilityCommand(process.env.ORCA_CLI_COMMAND)
  if (command === 'orca' || command === 'orca-ide' || command === 'manta') {
    return command
  }
  throw new RuntimeClientError(
    'invalid_argument',
    'The packaged Manta launcher did not provide a valid resume command. No question was created.'
  )
}

export async function flushOrchestrationStdout(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    process.stdout.write('', (error) => {
      if (error) {
        reject(error)
      } else {
        resolve()
      }
    })
  })
}

export function isDevCliInvocation(): boolean {
  const userDataPath = process.env.ORCA_USER_DATA_PATH
  return (
    process.env.ORCA_DEV_CLI_INVOCATION === '1' ||
    (userDataPath?.includes('manta-dev') ?? false) ||
    (userDataPath?.includes('orca-dev') ?? false)
  )
}

// The launcher path selects the runtime. Its legacy basename need not appear in help.
export function resolveInvokedCliCommand(): 'manta' | 'manta-dev' {
  const name = compatibilityCommand(process.env.ORCA_CLI_COMMAND)
  if (name) {
    return name === 'manta-dev' || name === 'orca-dev' ? 'manta-dev' : 'manta'
  }
  return isDevCliInvocation() ? 'manta-dev' : 'manta'
}

// Command lines only: leaves `name:orca`, paths, `orca://`, `orca-ide` and quoted `orca` names intact.
const CLI_COMMAND_WORD = /(^|[\s`(])manta(?=\s|$)/gm
// Skip whole quoted flag values (e.g. `--environment 'run orca dev'`) so no alternative rewrites inside them.
const NEXT_STEP_CLI_COMMAND_SEGMENT =
  /((?:^|[\s(`])--?[a-zA-Z0-9][-\w]*[=\s](?:'(?:[^']|'\\'')*'|"(?:[^"\\]|\\.)*"))|(^|[`$']\s*|\b(?:Run|run)\s+)(?:orca(?:-ide)?|manta)(?=\s|$)/gm

export function withInvokedCliCommand(text: string): string {
  const command = resolveInvokedCliCommand()
  return command === 'manta'
    ? text
    : text.replace(CLI_COMMAND_WORD, (_match, prefix: string) => `${prefix}${command}`)
}

export function withInvokedCliCommandInNextStep(text: string): string {
  const command = resolveInvokedCliCommand()
  return text.replace(
    NEXT_STEP_CLI_COMMAND_SEGMENT,
    (match, flagValue: string | undefined, prefix: string | undefined) =>
      flagValue !== undefined ? match : `${prefix ?? ''}${command}`
  )
}

export function withInvokedCliCommandInErrorData(data: unknown): unknown {
  if (!data || typeof data !== 'object' || !('nextSteps' in data)) {
    return data
  }
  const rawSteps = (data as { nextSteps?: unknown }).nextSteps
  if (!Array.isArray(rawSteps)) {
    return data
  }
  return {
    ...data,
    nextSteps: rawSteps.map((step) =>
      typeof step === 'string' ? withInvokedCliCommandInNextStep(step) : step
    )
  }
}
