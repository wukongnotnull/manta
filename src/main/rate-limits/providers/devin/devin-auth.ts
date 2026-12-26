import { lstatSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parse } from 'smol-toml'
import { z } from 'zod'
import { hasAppEnvironment } from '../../../../shared/app-lifecycle/app-environment'
import type {
  UsageRateLimitFailureKind,
  UsageReadingAccount
} from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import {
  getManagedDataAccountService,
  type ManagedDataAccountService
} from '../../../managed-data-accounts/service'

const DEFAULT_DEVIN_API_SERVER_URL = 'https://server.codeium.com'
const MAX_CREDENTIALS_BYTES = 1024 * 1024

export type DevinManagedAccountsReader = Pick<
  ManagedDataAccountService,
  'list' | 'environmentForAccount'
>

export type DevinAuthSession = {
  apiKey: string
  apiServerUrl: string
  authProvenance: string
  credentialSource: 'managed' | 'cli'
  readingAccount: UsageReadingAccount
}

export type DevinAuthReadResult =
  | {
      status: 'ok'
      configured: true
      session: DevinAuthSession
    }
  | {
      status: 'missing'
      configured: boolean
      authProvenance: string
      readingAccount: UsageReadingAccount
    }
  | {
      status: 'error'
      configured: true
      error: string
      failureKind: UsageRateLimitFailureKind
      authProvenance: string
      readingAccount: UsageReadingAccount
    }

const devinCredentialsSchema = lazyZodSchema(() =>
  z.object({
    windsurf_api_key: z.string().trim().min(1),
    api_server_url: z.string().optional()
  })
)

function defaultManagedAccountsReader(): DevinManagedAccountsReader | null {
  if (!hasAppEnvironment()) {
    return null
  }
  try {
    return getManagedDataAccountService()
  } catch {
    return null
  }
}

export function resolveSystemDevinDataHome(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  homeDir: string
): string {
  if (platform === 'win32') {
    const appData = env.APPDATA?.trim()
    return appData || join(homeDir, 'AppData', 'Roaming')
  }
  const xdgDataHome = env.XDG_DATA_HOME?.trim()
  return xdgDataHome || join(homeDir, '.local', 'share')
}

function normalizeDevinApiServerUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) {
    return DEFAULT_DEVIN_API_SERVER_URL
  }
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.username || parsed.password) {
    return null
  }
  const isHttps = parsed.protocol === 'https:'
  const isLoopbackHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '[::1]')
  if (!isHttps && !isLoopbackHttp) {
    return null
  }
  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '')
}

function isMissingFileError(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error.code === 'ENOENT' || error.code === 'ENOTDIR')
  )
}

export function readDevinAuthSession(options?: {
  managedAccounts?: () => DevinManagedAccountsReader | null
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
  homeDir?: string
}): DevinAuthReadResult {
  const platform = options?.platform ?? process.platform
  const env = options?.env ?? process.env
  const homeDir = options?.homeDir ?? homedir()
  const reader = (options?.managedAccounts ?? defaultManagedAccountsReader)()
  const managedState = reader?.list('devin') ?? { accounts: [], activeAccountId: null }
  const activeAccountId = managedState.activeAccountId
  const hasSavedManagedAccounts = managedState.accounts.length > 0

  let dataHome: string | undefined
  let authProvenance = 'system'
  let credentialSource: 'managed' | 'cli' = 'cli'
  let readingAccount: UsageReadingAccount = {
    accountId: null,
    runtime: 'host',
    wslDistro: null
  }

  if (activeAccountId && reader) {
    authProvenance = `managed:${activeAccountId}`
    credentialSource = 'managed'
    readingAccount = { accountId: activeAccountId, runtime: 'host', wslDistro: null }
    try {
      dataHome = reader.environmentForAccount('devin', activeAccountId).XDG_DATA_HOME
    } catch {
      return {
        status: 'error',
        configured: true,
        error: 'Selected Devin managed account could not be read.',
        failureKind: 'missing-credentials',
        authProvenance,
        readingAccount
      }
    }
  }

  const resolvedDataHome = dataHome || resolveSystemDevinDataHome(platform, env, homeDir)
  const credentialsPath = join(resolvedDataHome, 'devin', 'credentials.toml')

  let stat
  try {
    stat = lstatSync(credentialsPath)
  } catch (error) {
    if (isMissingFileError(error)) {
      return {
        status: 'missing',
        configured: hasSavedManagedAccounts || Boolean(activeAccountId),
        authProvenance,
        readingAccount
      }
    }
    return {
      status: 'error',
      configured: true,
      error: 'Devin credentials file could not be read.',
      failureKind: 'unknown',
      authProvenance,
      readingAccount
    }
  }

  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_CREDENTIALS_BYTES) {
    return {
      status: 'error',
      configured: true,
      error: 'Devin credentials file is not a valid regular file.',
      failureKind: 'parse',
      authProvenance,
      readingAccount
    }
  }

  let rawToml: string
  try {
    rawToml = readFileSync(credentialsPath, 'utf8')
  } catch {
    return {
      status: 'error',
      configured: true,
      error: 'Devin credentials file could not be read.',
      failureKind: 'unknown',
      authProvenance,
      readingAccount
    }
  }

  let parsedToml: unknown
  try {
    parsedToml = parse(rawToml)
  } catch {
    return {
      status: 'error',
      configured: true,
      error: 'Devin credentials file has invalid TOML syntax.',
      failureKind: 'parse',
      authProvenance,
      readingAccount
    }
  }

  const validated = devinCredentialsSchema.safeParse(parsedToml)
  if (!validated.success) {
    return {
      status: 'error',
      configured: true,
      error: 'Devin credentials file is missing windsurf_api_key.',
      failureKind: 'parse',
      authProvenance,
      readingAccount
    }
  }

  const apiServerUrl = normalizeDevinApiServerUrl(validated.data.api_server_url)
  if (!apiServerUrl) {
    return {
      status: 'error',
      configured: true,
      error: 'Devin API server URL must use HTTPS.',
      failureKind: 'parse',
      authProvenance,
      readingAccount
    }
  }

  return {
    status: 'ok',
    configured: true,
    session: {
      apiKey: validated.data.windsurf_api_key,
      apiServerUrl,
      authProvenance,
      credentialSource,
      readingAccount
    }
  }
}
