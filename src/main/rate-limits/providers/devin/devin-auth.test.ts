import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readDevinAuthSession, type DevinManagedAccountsReader } from './devin-auth'

const tempDirs: string[] = []

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'devin-auth-test-'))
  tempDirs.push(dir)
  return dir
}

function writeDevinCredentials(dataHome: string, toml: string): string {
  const dir = join(dataHome, 'devin')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, 'credentials.toml')
  writeFileSync(file, toml, 'utf8')
  return file
}

function emptyManagedAccounts(): DevinManagedAccountsReader {
  return {
    list: () => ({ accounts: [], activeAccountId: null }),
    environmentForAccount: () => ({})
  }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

describe('readDevinAuthSession', () => {
  it('prefers the active managed account directory over system default and stamps managed provenance', () => {
    const root = makeTempDir()
    const systemData = join(root, 'system-data')
    const managedData = join(root, 'managed-data')
    writeDevinCredentials(systemData, 'windsurf_api_key = "sys-secret"\n')
    writeDevinCredentials(
      managedData,
      'windsurf_api_key = "managed-secret"\napi_server_url = "https://server.codeium.com/"\n'
    )

    const managed: DevinManagedAccountsReader = {
      list: () => ({
        accounts: [
          { id: 'acct-1', label: 'Devin Max', integrations: ['devin'], createdAt: 1_700_000_000 }
        ],
        activeAccountId: 'acct-1'
      }),
      environmentForAccount: (_provider, id): Record<string, string> =>
        id === 'acct-1' ? { XDG_DATA_HOME: managedData } : {}
    }

    const result = readDevinAuthSession({
      managedAccounts: () => managed,
      platform: 'darwin',
      env: { XDG_DATA_HOME: systemData },
      homeDir: root
    })

    expect(result).toEqual({
      status: 'ok',
      configured: true,
      session: {
        apiKey: 'managed-secret',
        apiServerUrl: 'https://server.codeium.com',
        authProvenance: 'managed:acct-1',
        credentialSource: 'managed',
        readingAccount: { accountId: 'acct-1', runtime: 'host', wslDistro: null }
      }
    })
  })

  it('resolves POSIX XDG_DATA_HOME and Windows APPDATA system default paths when no managed account is active', () => {
    const posixHome = makeTempDir()
    writeDevinCredentials(join(posixHome, '.local', 'share'), 'windsurf_api_key = "posix-key"\n')

    const posixResult = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'linux',
      env: {},
      homeDir: posixHome
    })
    expect(posixResult.status).toBe('ok')
    if (posixResult.status === 'ok') {
      expect(posixResult.session.apiKey).toBe('posix-key')
      expect(posixResult.session.apiServerUrl).toBe('https://server.codeium.com')
      expect(posixResult.session.authProvenance).toBe('system')
      expect(posixResult.session.readingAccount.accountId).toBeNull()
    }

    const winRoot = makeTempDir()
    const winAppData = join(winRoot, 'RoamingCustom')
    writeDevinCredentials(winAppData, 'windsurf_api_key = "win-key"\n')

    const winResult = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'win32',
      env: { APPDATA: winAppData },
      homeDir: winRoot
    })
    expect(winResult.status).toBe('ok')
    if (winResult.status === 'ok') {
      expect(winResult.session.apiKey).toBe('win-key')
    }
  })

  it('distinguishes unconfigured absence from an empty system slot when saved managed accounts exist', () => {
    const home = makeTempDir()

    const unconfigured = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'darwin',
      env: {},
      homeDir: home
    })
    expect(unconfigured).toEqual({
      status: 'missing',
      configured: false,
      authProvenance: 'system',
      readingAccount: { accountId: null, runtime: 'host', wslDistro: null }
    })

    const savedButSystemSelected: DevinManagedAccountsReader = {
      list: () => ({
        accounts: [
          { id: 'acct-1', label: 'Work', integrations: ['devin'], createdAt: 1_700_000_000 }
        ],
        activeAccountId: null
      }),
      environmentForAccount: () => ({})
    }
    const configuredMissing = readDevinAuthSession({
      managedAccounts: () => savedButSystemSelected,
      platform: 'darwin',
      env: {},
      homeDir: home
    })
    expect(configuredMissing).toEqual({
      status: 'missing',
      configured: true,
      authProvenance: 'system',
      readingAccount: { accountId: null, runtime: 'host', wslDistro: null }
    })
  })

  it('rejects symbolic link credential files and non-HTTPS remote api_server_url endpoints', () => {
    const root = makeTempDir()
    const outside = join(root, 'outside.toml')
    writeFileSync(outside, 'windsurf_api_key = "stolen-key"\n', 'utf8')
    mkdirSync(join(root, 'symlink-data', 'devin'), { recursive: true })
    symlinkSync(outside, join(root, 'symlink-data', 'devin', 'credentials.toml'))

    const symlinkResult = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'darwin',
      env: { XDG_DATA_HOME: join(root, 'symlink-data') },
      homeDir: root
    })
    expect(symlinkResult.status).toBe('error')
    if (symlinkResult.status === 'error') {
      expect(symlinkResult.failureKind).toBe('parse')
      expect(symlinkResult.error).not.toContain('stolen-key')
    }

    const insecureData = join(root, 'insecure-data')
    writeDevinCredentials(
      insecureData,
      'windsurf_api_key = "secret-token"\napi_server_url = "http://evil.example.com"\n'
    )
    const insecureResult = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'darwin',
      env: { XDG_DATA_HOME: insecureData },
      homeDir: root
    })
    expect(insecureResult.status).toBe('error')
    if (insecureResult.status === 'error') {
      expect(insecureResult.failureKind).toBe('parse')
      expect(insecureResult.error).not.toContain('secret-token')
    }

    const loopbackData = join(root, 'loopback-data')
    writeDevinCredentials(
      loopbackData,
      'windsurf_api_key = "test-token"\napi_server_url = "http://127.0.0.1:8787/"\n'
    )
    const loopbackResult = readDevinAuthSession({
      managedAccounts: emptyManagedAccounts,
      platform: 'darwin',
      env: { XDG_DATA_HOME: loopbackData },
      homeDir: root
    })
    expect(loopbackResult.status).toBe('ok')
    if (loopbackResult.status === 'ok') {
      expect(loopbackResult.session.apiServerUrl).toBe('http://127.0.0.1:8787')
    }
  })
})
