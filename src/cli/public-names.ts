import { ORCA_SESSION_ADDRESS_PREFIX } from '../shared/agent-session/identity/orca-session-address-prefix'

export const MANTA_SESSION_ADDRESS_PREFIX = 'manta_session_id:'

// Only documented CLI selectors cross into the existing runtime environment.
export function applyMantaCliEnvironment(env: NodeJS.ProcessEnv): void {
  for (const suffix of [
    'USER_DATA_PATH',
    'INSTANCE_ID',
    'ENVIRONMENT',
    'SERVE_RUNTIME',
    'TERMINAL_HANDLE',
    'TERMINAL_PROCESS_CEILING',
    'TERMINAL_MEMORY_MAX',
    'TERMINAL_MEMORY_SWAP_MAX'
  ]) {
    const value = env[`MANTA_${suffix}`]
    if (value !== undefined) {
      env[`ORCA_${suffix}`] = suffix === 'SERVE_RUNTIME' && value === 'node' ? 'orcad' : value
    }
  }
}

export function displaySessionAddress(value: string): string {
  return value.startsWith(ORCA_SESSION_ADDRESS_PREFIX)
    ? MANTA_SESSION_ADDRESS_PREFIX + value.slice(ORCA_SESSION_ADDRESS_PREFIX.length)
    : value
}

// Keep wire addresses stable for older servers. Never rewrite message bodies or arbitrary IDs.
export function normalizeSessionSelectors(
  path: readonly string[],
  flags: Map<string, string | boolean>
): void {
  const keys =
    path[0] === 'agent' && ['show', 'read', 'send'].includes(path[1])
      ? ['id']
      : path[0] === 'orchestration'
        ? ['to', 'from']
        : path.join(' ') === 'bot chats open'
          ? ['chat']
          : []
  for (const key of keys) {
    const value = flags.get(key)
    if (typeof value !== 'string') {
      continue
    }
    const prefix = key === 'chat' && value.startsWith('chat:') ? 'chat:' : ''
    if (value.startsWith(prefix + MANTA_SESSION_ADDRESS_PREFIX)) {
      flags.set(
        key,
        prefix +
          ORCA_SESSION_ADDRESS_PREFIX +
          value.slice(prefix.length + MANTA_SESSION_ADDRESS_PREFIX.length)
      )
    }
  }
}
