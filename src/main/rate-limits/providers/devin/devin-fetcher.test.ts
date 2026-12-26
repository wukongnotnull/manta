import { describe, expect, it, vi } from 'vitest'
import {
  startDevinUsageFetch,
  runDevinOnlyUsageCycle,
  type DevinUsageHost
} from '../../service/service-devin-usage-fetch'
import type { ProviderRateLimits } from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { fetchDevinRateLimits } from './devin-fetcher'
import type { DevinAuthReadResult } from './devin-auth'

const OK_AUTH: DevinAuthReadResult = {
  status: 'ok',
  configured: true,
  session: {
    apiKey: 'secret-devin-api-key',
    apiServerUrl: 'https://server.codeium.com',
    authProvenance: 'managed:acct-1',
    credentialSource: 'managed',
    readingAccount: { accountId: 'acct-1', runtime: 'host', wslDistro: null }
  }
}

describe('fetchDevinRateLimits', () => {
  it('fetches GetUserStatus via Connect-RPC JSON and stamps reading metadata without leaking secrets', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe(
        'https://server.codeium.com/exa.seat_management_pb.SeatManagementService/GetUserStatus'
      )
      expect(init?.method).toBe('POST')
      const headers = init?.headers as Record<string, string>
      expect(headers['Connect-Protocol-Version']).toBe('1')
      expect(headers['Content-Type']).toBe('application/json')
      expect(JSON.parse(String(init?.body))).toMatchObject({
        metadata: { apiKey: 'secret-devin-api-key', ideName: 'devin-cli' }
      })
      return new Response(
        JSON.stringify({
          userStatus: {
            planStatus: {
              dailyQuotaRemainingPercent: 100,
              weeklyQuotaRemainingPercent: 67,
              weeklyQuotaResetAtUnix: '1798358400',
              planInfo: { planName: 'Max', hideDailyQuota: true }
            }
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    })

    const outcome = await fetchDevinRateLimits({
      authReadResult: OK_AUTH,
      httpClient: { fetch: fetchMock, proxySession: () => null }
    })

    expect(outcome.configured).toBe(true)
    expect(outcome.rateLimits.status).toBe('ok')
    expect(outcome.rateLimits.planType).toBe('Max')
    expect(outcome.rateLimits.session).toBeNull()
    expect(outcome.rateLimits.weekly?.usedPercent).toBe(33)
    expect(outcome.rateLimits.usageMetadata).toMatchObject({
      source: 'cli',
      credentialSource: 'managed',
      authProvenance: 'managed:acct-1',
      readingAccount: { accountId: 'acct-1', runtime: 'host', wslDistro: null },
      attemptedAccount: { accountId: 'acct-1', runtime: 'host', wslDistro: null }
    })
    expect(JSON.stringify(outcome)).not.toContain('secret-devin-api-key')
  })

  it('classifies HTTP 401/403 as stale-token and HTTP 429 Retry-After as rate-limited', async () => {
    const unauthorized = await fetchDevinRateLimits({
      authReadResult: OK_AUTH,
      httpClient: {
        fetch: async () =>
          new Response(JSON.stringify({ code: 'unauthenticated', message: 'invalid key' }), {
            status: 401
          }),
        proxySession: () => null
      }
    })

    expect(unauthorized.configured).toBe(true)
    expect(unauthorized.rateLimits.status).toBe('error')
    expect(unauthorized.rateLimits.usageMetadata?.failureKind).toBe('stale-token')
    expect(unauthorized.rateLimits.usageMetadata?.authProvenance).toBe('managed:acct-1')

    const nowMs = 1_798_000_000_000
    const limited = await fetchDevinRateLimits({
      authReadResult: OK_AUTH,
      nowMs,
      httpClient: {
        fetch: async () =>
          new Response('Too many requests', {
            status: 429,
            headers: { 'retry-after': '120' }
          }),
        proxySession: () => null
      }
    })

    expect(limited.rateLimits.status).toBe('error')
    expect(limited.rateLimits.usageMetadata?.failureKind).toBe('rate-limited')
    expect(limited.rateLimits.usageMetadata?.retryAtMs).toBe(nowMs + 120_000)
  })

  it('returns unavailable when unconfigured, and sign-in error when saved managed accounts exist on an unauthenticated slot', async () => {
    const unconfigured = await fetchDevinRateLimits({
      authReadResult: {
        status: 'missing',
        configured: false,
        authProvenance: 'system',
        readingAccount: { accountId: null, runtime: 'host', wslDistro: null }
      }
    })
    expect(unconfigured.configured).toBe(false)
    expect(unconfigured.rateLimits.status).toBe('unavailable')
    expect(unconfigured.rateLimits.usageMetadata?.failureKind).toBe('missing-credentials')

    const missingOnConfigured = await fetchDevinRateLimits({
      authReadResult: {
        status: 'missing',
        configured: true,
        authProvenance: 'system',
        readingAccount: { accountId: null, runtime: 'host', wslDistro: null }
      }
    })
    expect(missingOnConfigured.configured).toBe(true)
    expect(missingOnConfigured.rateLimits.status).toBe('error')
    expect(missingOnConfigured.rateLimits.usageMetadata?.failureKind).toBe('missing-credentials')
  })

  it('replaces prior quota immediately when authProvenance switches accounts instead of retaining stale quota', async () => {
    let current: ProviderRateLimits | null = {
      provider: 'devin',
      session: null,
      weekly: { usedPercent: 33, windowMinutes: 10_080, resetsAt: null, resetDescription: null },
      planType: 'Max',
      updatedAt: 1_798_000_000_000,
      error: null,
      status: 'ok',
      usageMetadata: { authProvenance: 'managed:acct-1' }
    }
    let configured = true
    const host: DevinUsageHost = {
      isEnabled: () => true,
      providerSignal: () => new AbortController().signal,
      getCurrent: () => current,
      setCurrent: (next) => {
        current = next
      },
      getConfigured: () => configured,
      setConfigured: (next) => {
        configured = next
      },
      getNetworkProxySettings: () => undefined,
      withFetchingStatus: (prev) =>
        prev ?? {
          provider: 'devin',
          session: null,
          weekly: null,
          updatedAt: 0,
          error: null,
          status: 'fetching'
        },
      // Simulate applyStalePolicy keeping previous quota on same-account errors
      applyStalePolicy: (fresh, prev) => (fresh.status === 'error' && prev ? prev : fresh),
      trackFailureStreak: () => {}
    }

    const switchedError: ProviderRateLimits = {
      provider: 'devin',
      session: null,
      weekly: null,
      updatedAt: 0,
      error: 'Not signed in to Devin',
      status: 'error',
      usageMetadata: { failureKind: 'missing-credentials', authProvenance: 'system' }
    }
    const task = startDevinUsageFetch(host, new AbortController().signal)
    task.abort()
    await task.promise
    const resolved = task.resolve({ status: 'fulfilled', value: switchedError })
    expect(resolved).toEqual(switchedError)
    expect(typeof runDevinOnlyUsageCycle).toBe('function')
  })
})
