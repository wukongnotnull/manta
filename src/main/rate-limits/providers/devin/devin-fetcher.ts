import type {
  ProviderRateLimitStatus,
  ProviderRateLimits,
  UsageRateLimitFailureKind,
  UsageRateLimitMetadata
} from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { NetworkProxySettings } from '../../../../shared/network/network-proxy'
import { abortSignalWithTimeout } from '../../../lib/abort-signal-with-timeout'
import { getMainHttpClient, type MainHttpClient } from '../../../network/http-client'
import { withUsageReadingAccount } from '../usage-reading-account'
import { classifyThrownUsageRequestError } from '../usage-request-failure-kind'
import { parseUsageRetryAfterMs } from '../usage-retry-after'
import { readDevinAuthSession, type DevinAuthReadResult, type DevinAuthSession } from './devin-auth'
import { mapDevinUserStatus } from './devin-usage-mapping'

const GET_USER_STATUS_PATH = '/exa.seat_management_pb.SeatManagementService/GetUserStatus'
const API_TIMEOUT_MS = 10_000

export const DEVIN_SIGNED_OUT_MESSAGE =
  'Not signed in to Devin — run `devin` to sign in or add an account with `manta account add --agent devin`'
export const DEVIN_EXPIRED_MESSAGE =
  'Devin sign-in expired — run `devin` to sign in again or switch accounts in Settings'

export type DevinRateLimitFetchOutcome = {
  configured: boolean
  rateLimits: ProviderRateLimits
}

function makeDevinResult(
  status: ProviderRateLimitStatus,
  error: string | null,
  nowMs: number,
  extra?: Partial<
    Pick<ProviderRateLimits, 'session' | 'weekly' | 'monthly' | 'planType' | 'usageMetadata'>
  >
): ProviderRateLimits {
  return {
    provider: 'devin',
    session: extra?.session ?? null,
    weekly: extra?.weekly ?? null,
    ...(extra?.monthly !== undefined ? { monthly: extra.monthly } : {}),
    ...(extra?.planType !== undefined ? { planType: extra.planType } : {}),
    updatedAt: status === 'ok' ? nowMs : 0,
    error,
    status,
    ...(extra?.usageMetadata ? { usageMetadata: extra.usageMetadata } : {})
  }
}

function sessionMetadata(
  session: DevinAuthSession,
  extra?: Partial<UsageRateLimitMetadata>
): UsageRateLimitMetadata {
  return {
    source: 'cli',
    credentialSource: session.credentialSource,
    authProvenance: session.authProvenance,
    ...extra
  }
}

function classifyConnectErrorCode(bodyText: string): UsageRateLimitFailureKind | null {
  if (!bodyText) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(bodyText)
    if (typeof parsed !== 'object' || parsed === null || !('code' in parsed)) {
      return null
    }
    const code = typeof parsed.code === 'string' ? parsed.code.toLowerCase() : ''
    if (code === 'unauthenticated' || code === 'permission_denied') {
      return 'stale-token'
    }
    if (code === 'resource_exhausted') {
      return 'rate-limited'
    }
  } catch {
    // Non-JSON error bodies fall back to HTTP status classification.
  }
  return null
}

async function dispatchDevinGetUserStatus(
  client: MainHttpClient,
  session: DevinAuthSession,
  signal: AbortSignal | undefined,
  networkProxySettings: NetworkProxySettings | undefined
): Promise<Response> {
  const url = `${session.apiServerUrl}${GET_USER_STATUS_PATH}`
  const init: RequestInit = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      metadata: {
        apiKey: session.apiKey,
        ideName: 'devin-cli',
        ideVersion: '0.1.0',
        extensionVersion: '0.1.0',
        locale: 'en'
      }
    }),
    signal: abortSignalWithTimeout(signal, API_TIMEOUT_MS)
  }
  if (
    !client.appliesConfiguredProxy &&
    networkProxySettings?.httpProxyUrl?.trim() &&
    client.fetchThroughProxy
  ) {
    return client.fetchThroughProxy(networkProxySettings, url, init)
  }
  return client.fetch(url, init)
}

export async function fetchDevinRateLimits(options?: {
  signal?: AbortSignal
  authReadResult?: DevinAuthReadResult
  networkProxySettings?: NetworkProxySettings
  httpClient?: MainHttpClient
  nowMs?: number
}): Promise<DevinRateLimitFetchOutcome> {
  const nowMs = options?.nowMs ?? Date.now()
  const readResult = options?.authReadResult ?? readDevinAuthSession()

  if (readResult.status === 'missing') {
    const status: ProviderRateLimitStatus = readResult.configured ? 'error' : 'unavailable'
    return {
      configured: readResult.configured,
      rateLimits: withUsageReadingAccount(
        makeDevinResult(status, DEVIN_SIGNED_OUT_MESSAGE, nowMs, {
          usageMetadata: {
            failureKind: 'missing-credentials',
            authProvenance: readResult.authProvenance
          }
        }),
        readResult.readingAccount
      )
    }
  }

  if (readResult.status === 'error') {
    return {
      configured: readResult.configured,
      rateLimits: withUsageReadingAccount(
        makeDevinResult('error', readResult.error, nowMs, {
          usageMetadata: {
            failureKind: readResult.failureKind,
            authProvenance: readResult.authProvenance
          }
        }),
        readResult.readingAccount
      )
    }
  }

  const { session } = readResult
  const client = options?.httpClient ?? getMainHttpClient()

  try {
    const res = await dispatchDevinGetUserStatus(
      client,
      session,
      options?.signal,
      options?.networkProxySettings
    )
    const retryAfterHeader = res.headers.get('retry-after')

    if (res.status === 401 || res.status === 403) {
      await res.body?.cancel().catch(() => undefined)
      return {
        configured: true,
        rateLimits: withUsageReadingAccount(
          makeDevinResult('error', DEVIN_EXPIRED_MESSAGE, nowMs, {
            usageMetadata: sessionMetadata(session, { failureKind: 'stale-token' })
          }),
          session.readingAccount
        )
      }
    }

    if (res.status === 429) {
      await res.body?.cancel().catch(() => undefined)
      const retryAfterMs = parseUsageRetryAfterMs(retryAfterHeader, nowMs)
      return {
        configured: true,
        rateLimits: withUsageReadingAccount(
          makeDevinResult('error', 'Devin usage request rate limited (HTTP 429)', nowMs, {
            usageMetadata: sessionMetadata(session, {
              failureKind: 'rate-limited',
              ...(retryAfterMs !== null ? { retryAtMs: nowMs + retryAfterMs } : {})
            })
          }),
          session.readingAccount
        )
      }
    }

    if (!res.ok) {
      const errorBody = await res.text().catch(() => '')
      const connectKind = classifyConnectErrorCode(errorBody)
      if (connectKind === 'stale-token') {
        return {
          configured: true,
          rateLimits: withUsageReadingAccount(
            makeDevinResult('error', DEVIN_EXPIRED_MESSAGE, nowMs, {
              usageMetadata: sessionMetadata(session, { failureKind: 'stale-token' })
            }),
            session.readingAccount
          )
        }
      }
      const failureKind: UsageRateLimitFailureKind =
        connectKind ?? (res.status >= 500 ? 'server' : 'unknown')
      return {
        configured: true,
        rateLimits: withUsageReadingAccount(
          makeDevinResult('error', `Devin usage request failed (HTTP ${res.status})`, nowMs, {
            usageMetadata: sessionMetadata(session, { failureKind })
          }),
          session.readingAccount
        )
      }
    }

    let payload: unknown
    try {
      payload = await res.json()
    } catch {
      return {
        configured: true,
        rateLimits: withUsageReadingAccount(
          makeDevinResult('error', 'Devin usage response was not valid JSON', nowMs, {
            usageMetadata: sessionMetadata(session, { failureKind: 'parse' })
          }),
          session.readingAccount
        )
      }
    }

    const mapped = mapDevinUserStatus(payload)
    if (!mapped.hasUsage) {
      return {
        configured: true,
        rateLimits: withUsageReadingAccount(
          makeDevinResult(
            'unavailable',
            'Devin did not report plan quota for this account',
            nowMs,
            {
              planType: mapped.planType,
              usageMetadata: sessionMetadata(session, { failureKind: 'usage-unavailable' })
            }
          ),
          session.readingAccount
        )
      }
    }

    return {
      configured: true,
      rateLimits: withUsageReadingAccount(
        makeDevinResult('ok', null, nowMs, {
          session: mapped.session,
          weekly: mapped.weekly,
          monthly: mapped.monthly,
          planType: mapped.planType,
          usageMetadata: sessionMetadata(session, { lastSuccessfulSource: 'cli' })
        }),
        session.readingAccount
      )
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Devin usage request failed'
    return {
      configured: true,
      rateLimits: withUsageReadingAccount(
        makeDevinResult('error', message, nowMs, {
          usageMetadata: sessionMetadata(session, {
            failureKind: classifyThrownUsageRequestError(error)
          })
        }),
        session.readingAccount
      )
    }
  }
}
