import { describe, expect, it } from 'vitest'
import {
  botsPageLocationKey,
  isBotsHistoryEntry,
  type BotsPageLocation
} from './bots-page-location'
import { appendBotsPageEntry } from './bots-page-history'
import {
  getHistoryEntryKey,
  rewindHistoryIndexPastView,
  type WorktreeNavHistoryEntry
} from './workspace-navigation-history'
import type { AppState } from '../../types'
import { makeWorktree } from '../worktrees/worktree.test-fixture'

const home: BotsPageLocation = { kind: 'bot-home', hostId: 'local', botId: 'bot-1' }
const chat: BotsPageLocation = {
  kind: 'bot-chat',
  hostId: 'local',
  botId: 'bot-1',
  sessionId: 'sess-1'
}
const room: BotsPageLocation = {
  kind: 'group-room',
  hostId: 'local',
  groupId: 'grp-1',
  roomId: 'room-1'
}

function historyOf(
  entries: WorktreeNavHistoryEntry[],
  index = entries.length - 1
): { worktreeNavHistory: WorktreeNavHistoryEntry[]; worktreeNavHistoryIndex: number } {
  return { worktreeNavHistory: entries, worktreeNavHistoryIndex: index }
}

describe('botsPageLocationKey', () => {
  it('keys each kind by its host-qualified identity', () => {
    expect(botsPageLocationKey(home)).toBe('home:local:bot-1')
    expect(botsPageLocationKey(chat)).toBe('chat:local:bot-1:sess-1')
    expect(botsPageLocationKey(room)).toBe('room:local:grp-1:room-1')
    // The same bot id on another host is another bot.
    expect(botsPageLocationKey({ ...home, hostId: 'ssh:host-2' })).not.toBe(
      botsPageLocationKey(home)
    )
  })
})

describe('appendBotsPageEntry', () => {
  it('replaces the plain bots sentinel in place, so Back never lands on a duplicate', () => {
    const s = historyOf(['worktree-1', 'bots'])
    const next = appendBotsPageEntry(s, home)
    expect(next.worktreeNavHistory).toEqual(['worktree-1', { kind: 'bots-page', location: home }])
    expect(next.worktreeNavHistoryIndex).toBe(1)
  })

  it('drops the sentinel instead of duplicating the previous entry when reselecting it', () => {
    // Open page, select bot, leave, reopen: the sentinel sits over the same bot's entry.
    const s = historyOf(['worktree-1', { kind: 'bots-page', location: home }, 'bots'])
    const next = appendBotsPageEntry(s, home)
    expect(next.worktreeNavHistory).toEqual(['worktree-1', { kind: 'bots-page', location: home }])
    expect(next.worktreeNavHistoryIndex).toBe(1)
  })

  it('keeps the sentinel replacement when the previous entry is another location', () => {
    const s = historyOf(['worktree-1', { kind: 'bots-page', location: chat }, 'bots'])
    const next = appendBotsPageEntry(s, home)
    expect(next.worktreeNavHistory).toEqual([
      'worktree-1',
      { kind: 'bots-page', location: chat },
      { kind: 'bots-page', location: home }
    ])
    expect(next.worktreeNavHistoryIndex).toBe(2)
  })

  it('appends a new selection over a previous bots-page entry', () => {
    const s = historyOf(['worktree-1', { kind: 'bots-page', location: home }])
    const next = appendBotsPageEntry(s, chat)
    expect(next.worktreeNavHistory).toEqual([
      'worktree-1',
      { kind: 'bots-page', location: home },
      { kind: 'bots-page', location: chat }
    ])
    expect(next.worktreeNavHistoryIndex).toBe(2)
  })

  it('does not duplicate the current location', () => {
    const s = historyOf([{ kind: 'bots-page', location: home }])
    const next = appendBotsPageEntry(s, home)
    expect(next.worktreeNavHistory).toHaveLength(1)
    expect(next.worktreeNavHistoryIndex).toBe(0)
  })

  it('return mode steps the index back when the destination is the previous entry', () => {
    const s = historyOf([
      { kind: 'bots-page', location: home },
      { kind: 'bots-page', location: chat }
    ])
    const next = appendBotsPageEntry(s, home, 'return')
    expect(next.worktreeNavHistoryIndex).toBe(0)
    // Forward still reaches the page that was left.
    expect(next.worktreeNavHistory[1]).toEqual({ kind: 'bots-page', location: chat })
  })

  it('return mode appends when the destination is not the previous entry', () => {
    const s = historyOf([
      { kind: 'bots-page', location: home },
      { kind: 'bots-page', location: chat }
    ])
    const next = appendBotsPageEntry(s, room, 'return')
    expect(next.worktreeNavHistoryIndex).toBe(2)
    expect(next.worktreeNavHistory[2]).toEqual({ kind: 'bots-page', location: room })
  })
})

describe('getHistoryEntryKey', () => {
  it('distinguishes the sentinel from semantic entries and entries from each other', () => {
    expect(getHistoryEntryKey('bots')).toBe('view:bots')
    const key = getHistoryEntryKey({ kind: 'bots-page', location: home })
    expect(key).toBe(`view:bots-page:${botsPageLocationKey(home)}`)
    expect(key).not.toBe(getHistoryEntryKey({ kind: 'bots-page', location: chat }))
  })
})

describe('rewindHistoryIndexPastView', () => {
  it('steps the index past bots-page entries as well as the sentinel when the page closes', () => {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: test double with only the fields the rewind reads.
    const state = {
      worktreeNavHistory: [
        'worktree-1',
        { kind: 'bots-page', location: home },
        { kind: 'bots-page', location: chat }
      ] satisfies WorktreeNavHistoryEntry[],
      worktreeNavHistoryIndex: 2,
      folderWorkspaces: [],
      worktreesByRepo: { 'repo-1': [makeWorktree({ id: 'worktree-1', repoId: 'repo-1' })] }
    } as unknown as AppState
    expect(rewindHistoryIndexPastView(state, 'bots')).toBe(0)
  })
})

describe('isBotsHistoryEntry', () => {
  it('covers the sentinel and semantic entries but no other pages', () => {
    expect(isBotsHistoryEntry('bots')).toBe(true)
    expect(isBotsHistoryEntry({ kind: 'bots-page', location: home })).toBe(true)
    expect(isBotsHistoryEntry('automations')).toBe(false)
    expect(isBotsHistoryEntry('worktree-1')).toBe(false)
    expect(isBotsHistoryEntry(undefined)).toBe(false)
  })
})
