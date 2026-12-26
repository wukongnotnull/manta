import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import SyncDatabase from '../sqlite/sync-database'
import { selectDevinUsageRows } from './devin-usage-row-queries'
import { parseDevinUsageRow } from './devin-usage-row-parsing'
import {
  DEVIN_USAGE_FIXTURE_EPOCH_S,
  writeDevinUsageDatabase,
  type DevinUsageFixtureSpec
} from './devin-usage-sqlite-fixture'

let root: string
let dbPath: string
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'orca-devin-usage-parse-')))
  dbPath = join(root, 'devin', 'cli', 'sessions.db')
})
afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

function parseAll(spec: DevinUsageFixtureSpec) {
  writeDevinUsageDatabase(dbPath, spec)
  const db = new SyncDatabase(dbPath, { readonly: true, fileMustExist: true })
  try {
    db.pragma('query_only = ON')
    return selectDevinUsageRows(db).map(parseDevinUsageRow)
  } finally {
    db.close()
  }
}

describe('parseDevinUsageRow', () => {
  it('extracts token metrics, model, cwd and timestamp from an assistant message', () => {
    const [event] = parseAll({
      sessions: [{ id: 'ses-1', workingDirectory: '/repo/wt', model: 'session-model' }],
      messages: [
        {
          sessionId: 'ses-1',
          createdAtS: DEVIN_USAGE_FIXTURE_EPOCH_S,
          metadataCreatedAt: '2026-12-26T15:48:59.597094Z',
          generationModel: 'swe-2-medium',
          metrics: {
            input_tokens: 21493,
            output_tokens: 120,
            cache_read_tokens: 12288,
            cache_creation_tokens: 256
          }
        }
      ]
    })

    expect(event).toEqual({
      sessionId: 'ses-1',
      timestamp: '2026-12-26T15:48:59.597Z',
      model: 'swe-2-medium',
      cwd: '/repo/wt',
      inputTokens: 21493,
      cachedInputTokens: 12288,
      cacheWriteInputTokens: 256,
      outputTokens: 120,
      reasoningOutputTokens: 0,
      totalTokens: 21613,
      dimensions: []
    })
  })

  it('falls back to the row created_at seconds and the session model', () => {
    const [event] = parseAll({
      sessions: [{ id: 'ses-1', workingDirectory: '/repo', model: 'fallback-model' }],
      messages: [
        {
          sessionId: 'ses-1',
          createdAtS: DEVIN_USAGE_FIXTURE_EPOCH_S,
          generationModel: null,
          metrics: { input_tokens: 10, output_tokens: 1 }
        }
      ]
    })

    expect(event?.timestamp).toBe(new Date(DEVIN_USAGE_FIXTURE_EPOCH_S * 1000).toISOString())
    expect(event?.model).toBe('fallback-model')
  })

  it('collects non-token CumulativeMetric dimensions verbatim', () => {
    const [event] = parseAll({
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      messages: [
        {
          sessionId: 'ses-1',
          metrics: { input_tokens: 5, output_tokens: 1 },
          dimensions: [
            {
              uid: 'agent_messages',
              groupTitle: 'Response Statistics',
              label: 'Agent messages',
              value: 1,
              tail: ' message'
            },
            {
              uid: 'input_tokens',
              groupTitle: 'Token Usage',
              label: 'Input tokens',
              value: 5,
              tail: ' token'
            },
            { uid: 'credits', groupTitle: 'Cost', label: 'Credits', value: 1.25, prefix: '≈' }
          ]
        }
      ]
    })

    expect(event?.dimensions).toEqual([
      {
        uid: 'agent_messages',
        groupTitle: 'Response Statistics',
        label: 'Agent messages',
        value: 1,
        prefix: '',
        tail: ' message'
      },
      { uid: 'credits', groupTitle: 'Cost', label: 'Credits', value: 1.25, prefix: '≈', tail: '' }
    ])
  })

  it('skips non-assistant rows and hidden sessions', () => {
    const events = parseAll({
      sessions: [
        { id: 'ses-1', workingDirectory: '/repo' },
        { id: 'ses-hidden', workingDirectory: '/repo', hidden: true }
      ],
      messages: [
        { sessionId: 'ses-1', role: 'user', metrics: { input_tokens: 9, output_tokens: 9 } },
        { sessionId: 'ses-1', metrics: { input_tokens: 5, output_tokens: 1 } },
        { sessionId: 'ses-hidden', metrics: { input_tokens: 9, output_tokens: 9 } }
      ]
    })

    expect(events).toHaveLength(1)
    expect(events[0]?.sessionId).toBe('ses-1')
  })

  it('drops malformed JSON, empty metrics and unparseable timestamps without failing', () => {
    const events = parseAll({
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      messages: [
        // Malformed JSON is excluded by the json_valid guard inside selectDevinUsageRows.
        { sessionId: 'ses-1', rawChatMessage: 'not json' },
        { sessionId: 'ses-1', metrics: null },
        {
          sessionId: 'ses-1',
          createdAtS: 0,
          metrics: { input_tokens: 1, output_tokens: 1 }
        }
      ]
    })

    expect(events).toEqual([null, null])
  })

  it('keeps a dimension-only event for billed accounts reporting no token metrics', () => {
    const [event] = parseAll({
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      messages: [
        {
          sessionId: 'ses-1',
          metrics: null,
          dimensions: [{ uid: 'acu', groupTitle: 'Cost', label: 'ACUs', value: 2 }]
        }
      ]
    })

    expect(event?.totalTokens).toBe(0)
    expect(event?.dimensions).toHaveLength(1)
  })

  it('returns no rows when the message_nodes table is missing', () => {
    writeDevinUsageDatabase(dbPath, {
      sessions: [{ id: 'ses-1', workingDirectory: '/repo' }],
      omitMessageNodes: true
    })
    const db = new SyncDatabase(dbPath, { readonly: true, fileMustExist: true })
    try {
      db.pragma('query_only = ON')
      expect(selectDevinUsageRows(db)).toEqual([])
    } finally {
      db.close()
    }
  })
})
