import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanDevinUsageDatabases } from './scanner'
import {
  DEVIN_USAGE_FIXTURE_EPOCH_S,
  writeDevinUsageDatabase,
  type DevinUsageFixtureSpec
} from './devin-usage-sqlite-fixture'

type ScanResult = Awaited<ReturnType<typeof scanDevinUsageDatabases>>

let root: string
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'orca-devin-usage-scan-')))
  vi.stubEnv('XDG_DATA_HOME', join(root, 'default-data'))
})
afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

function writeStore(cliDir: string, spec: DevinUsageFixtureSpec): void {
  writeDevinUsageDatabase(join(cliDir, 'sessions.db'), spec)
}

function assistantMessage(sessionId: string, input: number, output = 1) {
  return {
    sessionId,
    createdAtS: DEVIN_USAGE_FIXTURE_EPOCH_S,
    metrics: { input_tokens: input, output_tokens: output }
  }
}

describe('scanDevinUsageDatabases', () => {
  it('attributes sessions from the system default store and every managed account store', async () => {
    const worktreePath = join(root, 'repo', 'wt-1')
    mkdirSync(worktreePath, { recursive: true })
    writeStore(join(root, 'default-data', 'devin', 'cli'), {
      sessions: [{ id: 'ses_default', workingDirectory: worktreePath }],
      messages: [assistantMessage('ses_default', 10)]
    })
    const firstCli = join(root, 'accounts', 'a1', 'data', 'devin', 'cli')
    const secondCli = join(root, 'accounts', 'a2', 'data', 'devin', 'cli')
    writeStore(firstCli, {
      sessions: [{ id: 'ses_a1', workingDirectory: worktreePath }],
      messages: [assistantMessage('ses_a1', 100)]
    })
    writeStore(secondCli, {
      sessions: [{ id: 'ses_a2', workingDirectory: worktreePath }],
      messages: [assistantMessage('ses_a2', 1000)]
    })

    const result = await scanDevinUsageDatabases(
      [{ repoId: 'repo-1', worktreeId: 'wt-1', path: worktreePath, displayName: 'wt-1' }],
      [],
      undefined,
      [firstCli, secondCli, firstCli, join(root, 'accounts', 'missing')]
    )

    expect(result.processedDatabases).toHaveLength(3)
    expect(
      result.sessions
        .map((session) => [session.sessionId, session.primaryWorktreeId, session.totalInputTokens])
        .sort()
    ).toEqual([
      ['ses_a1', 'wt-1', 100],
      ['ses_a2', 'wt-1', 1000],
      ['ses_default', 'wt-1', 10]
    ])
  })

  it('counts a duplicated session id only from the highest-priority store', async () => {
    const activeCli = join(root, 'accounts', 'active', 'data', 'devin', 'cli')
    const otherCli = join(root, 'accounts', 'other', 'data', 'devin', 'cli')
    for (const [cli, tokens] of [
      [activeCli, 100],
      [otherCli, 999]
    ] as const) {
      writeStore(cli, {
        sessions: [{ id: 'ses_dup', workingDirectory: '/repo' }],
        messages: [assistantMessage('ses_dup', tokens)]
      })
    }

    const result = await scanDevinUsageDatabases([], [], undefined, [activeCli, otherCli])

    expect(result.sessions).toHaveLength(1)
    expect(result.sessions[0]?.totalInputTokens).toBe(100)
  })

  it('reuses a cached projection while mtime, size and WAL state are unchanged', async () => {
    const cli = join(root, 'accounts', 'a1', 'data', 'devin', 'cli')
    writeStore(cli, {
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      messages: [assistantMessage('ses-1', 42)]
    })

    const first = await scanDevinUsageDatabases([], [], undefined, [cli])
    expect(first.sessions[0]?.totalInputTokens).toBe(42)

    const second = await scanDevinUsageDatabases([], first.processedDatabases, undefined, [cli])
    expect(second.sessions[0]?.totalInputTokens).toBe(42)
    expect(second.processedDatabases[0]).toBe(first.processedDatabases[0])
  })

  it('reclaims sessions a deleted owner left to stores with deferred claims', async () => {
    const ownerCli = join(root, 'accounts', 'owner', 'data', 'devin', 'cli')
    const siblingCli = join(root, 'accounts', 'sibling', 'data', 'devin', 'cli')
    const spec = {
      sessions: [{ id: 'ses_dup', workingDirectory: '/repo' }],
      messages: [assistantMessage('ses_dup', 50)]
    }
    writeStore(ownerCli, spec)
    writeStore(siblingCli, spec)

    const first = await scanDevinUsageDatabases([], [], undefined, [ownerCli, siblingCli])
    expect(first.sessions[0]?.totalInputTokens).toBe(50)
    expect(
      first.processedDatabases.find((db) => db.path.includes('sibling'))?.hasDeferredClaims
    ).toBe(true)

    rmSync(ownerCli, { recursive: true, force: true })
    const second = await scanDevinUsageDatabases([], first.processedDatabases, undefined, [
      siblingCli
    ])
    expect(second.sessions[0]?.totalInputTokens).toBe(50)
  })

  it('degrades a store missing message_nodes to an empty projection', async () => {
    const cli = join(root, 'accounts', 'a1', 'data', 'devin', 'cli')
    writeStore(cli, {
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      omitMessageNodes: true
    })

    const result: ScanResult = await scanDevinUsageDatabases([], [], undefined, [cli])
    expect(result.sessions).toEqual([])
    expect(result.dailyAggregates).toEqual([])
    expect(result.processedDatabases).toHaveLength(1)
  })

  it('folds server-reported dimensions into session and daily totals', async () => {
    const cli = join(root, 'accounts', 'a1', 'data', 'devin', 'cli')
    writeStore(cli, {
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      messages: [
        {
          sessionId: 'ses-1',
          metrics: { input_tokens: 10, output_tokens: 2 },
          dimensions: [
            {
              uid: 'agent_messages',
              groupTitle: 'Response Statistics',
              label: 'Agent messages',
              value: 1
            },
            { uid: 'credits', groupTitle: 'Cost', label: 'Credits', value: 1.5 }
          ]
        },
        {
          sessionId: 'ses-1',
          metrics: { input_tokens: 10, output_tokens: 3 },
          dimensions: [
            {
              uid: 'agent_messages',
              groupTitle: 'Response Statistics',
              label: 'Agent messages',
              value: 1
            },
            { uid: 'credits', groupTitle: 'Cost', label: 'Credits', value: 0.5 }
          ]
        }
      ]
    })

    const result = await scanDevinUsageDatabases([], [], undefined, [cli])
    expect(result.sessions[0]?.dimensionTotals).toEqual([
      {
        uid: 'agent_messages',
        groupTitle: 'Response Statistics',
        label: 'Agent messages',
        value: 2,
        prefix: '',
        tail: ''
      },
      { uid: 'credits', groupTitle: 'Cost', label: 'Credits', value: 2, prefix: '', tail: '' }
    ])
    expect(result.dailyAggregates[0]?.dimensionTotals).toEqual(result.sessions[0]?.dimensionTotals)
  })
})
