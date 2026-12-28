import { describe, expect, it } from 'vitest'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { buildDateSessionRows, buildStatusSessionRows } from './use-date-session-rows'

const repo: Repo = {
  id: 'repo-1',
  path: '/repos/manta',
  displayName: 'manta',
  badgeColor: '#000000',
  addedAt: 0
}

function makeWorktree(id: string): Worktree {
  return {
    id,
    repoId: repo.id,
    path: `/repos/${id}`,
    branch: 'refs/heads/main',
    head: 'abc',
    isBare: false,
    isMainWorktree: true,
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    comment: '',
    isUnread: false,
    isPinned: false,
    displayName: 'main',
    sortOrder: 0,
    lastActivityAt: 0
  }
}

function makeSessionRow(args: {
  paneKey: string
  worktreeId: string
  createdAt: number
  updatedAt: number
  state?: DashboardAgentRow['state']
  entryState?: DashboardAgentRow['entry']['state']
  interrupted?: boolean
  mainAgentFailed?: boolean
}): DashboardAgentRow {
  const rowState = args.state ?? 'done'
  const entryState =
    args.entryState ?? (rowState === 'idle' || rowState === 'unverifiable' ? 'done' : rowState)
  return {
    paneKey: args.paneKey,
    agentType: 'claude',
    rowSource: 'live',
    state: rowState,
    startedAt: args.createdAt,
    tab: {
      id: args.paneKey,
      ptyId: null,
      worktreeId: args.worktreeId,
      title: args.paneKey,
      customTitle: null,
      color: null,
      createdAt: args.createdAt,
      sortOrder: 0
    },
    entry: {
      paneKey: args.paneKey,
      state: entryState,
      prompt: args.paneKey,
      updatedAt: args.updatedAt,
      stateStartedAt: args.updatedAt,
      stateHistory: [],
      ...(args.interrupted ? { interrupted: true } : {}),
      ...(args.mainAgentFailed
        ? {
            mainAgent: {
              state: 'done',
              stateStartedAt: args.updatedAt,
              outcome: 'failure'
            }
          }
        : {})
    }
  }
}

function localTime(year: number, month: number, day: number, hour: number): number {
  return new Date(year, month - 1, day, hour, 0, 0).getTime()
}

describe('buildDateSessionRows', () => {
  it('groups session cards directly under newest-first date headers and sorts within each group', () => {
    const wtA = makeWorktree('wt-a')
    const wtB = makeWorktree('wt-b')
    const sessionRows = [
      makeSessionRow({
        paneKey: 'older-day',
        worktreeId: wtA.id,
        createdAt: localTime(2026, 12, 26, 10),
        updatedAt: localTime(2026, 12, 26, 12)
      }),
      makeSessionRow({
        paneKey: 'today-early-create-late-update',
        worktreeId: wtA.id,
        createdAt: localTime(2026, 12, 28, 9),
        updatedAt: localTime(2026, 12, 28, 18)
      }),
      makeSessionRow({
        paneKey: 'today-late-create-early-update',
        worktreeId: wtB.id,
        createdAt: localTime(2026, 12, 28, 15),
        updatedAt: localTime(2026, 12, 28, 16)
      })
    ]
    const repoMap = new Map([[repo.id, repo]])

    const recentDesc = buildDateSessionRows({
      worktrees: [wtA, wtB],
      sessionRows,
      repoMap,
      collapsedGroups: new Set(['date:2026-12-26']),
      sortBy: 'recent',
      sortDirection: 'desc'
    })

    expect(recentDesc.map((row) => row.type)).toEqual(['header', 'item', 'header'])
    expect(recentDesc[0]?.type === 'header' ? recentDesc[0].key : null).toBe('date:2026-12-28')
    expect(recentDesc[2]?.type === 'header' ? recentDesc[2].key : null).toBe('date:2026-12-26')
    expect(recentDesc[1]?.type === 'item' ? recentDesc[1].projectSessionPaneKeys : null).toEqual([
      'today-early-create-late-update',
      'today-late-create-early-update'
    ])

    const createdAsc = buildDateSessionRows({
      worktrees: [wtA, wtB],
      sessionRows,
      repoMap,
      collapsedGroups: new Set(),
      sortBy: 'created',
      sortDirection: 'asc'
    })
    expect(createdAsc[1]?.type === 'item' ? createdAsc[1].projectSessionPaneKeys : null).toEqual([
      'today-early-create-late-update',
      'today-late-create-early-update'
    ])

    const createdDesc = buildDateSessionRows({
      worktrees: [wtA, wtB],
      sessionRows,
      repoMap,
      collapsedGroups: new Set(),
      sortBy: 'created',
      sortDirection: 'desc'
    })
    expect(createdDesc[1]?.type === 'item' ? createdDesc[1].projectSessionPaneKeys : null).toEqual([
      'today-late-create-early-update',
      'today-early-create-late-update'
    ])
  })

  it('groups session cards by status in priority order and sorts within each status group', () => {
    const wtA = makeWorktree('wt-a')
    const wtB = makeWorktree('wt-b')
    const sessionRows = [
      makeSessionRow({
        paneKey: 'idle-row',
        worktreeId: wtA.id,
        createdAt: localTime(2026, 12, 28, 8),
        updatedAt: localTime(2026, 12, 28, 9),
        state: 'idle'
      }),
      makeSessionRow({
        paneKey: 'working-early-create-late-update',
        worktreeId: wtA.id,
        createdAt: localTime(2026, 12, 28, 9),
        updatedAt: localTime(2026, 12, 28, 18),
        state: 'working'
      }),
      makeSessionRow({
        paneKey: 'working-late-create-early-update',
        worktreeId: wtB.id,
        createdAt: localTime(2026, 12, 28, 15),
        updatedAt: localTime(2026, 12, 28, 16),
        state: 'working'
      }),
      makeSessionRow({
        paneKey: 'failed-row',
        worktreeId: wtB.id,
        createdAt: localTime(2026, 12, 28, 11),
        updatedAt: localTime(2026, 12, 28, 12),
        state: 'done',
        mainAgentFailed: true
      }),
      makeSessionRow({
        paneKey: 'waiting-row',
        worktreeId: wtA.id,
        createdAt: localTime(2026, 12, 28, 10),
        updatedAt: localTime(2026, 12, 28, 13),
        state: 'waiting'
      })
    ]
    const repoMap = new Map([[repo.id, repo]])

    const recentDesc = buildStatusSessionRows({
      worktrees: [wtA, wtB],
      sessionRows,
      repoMap,
      collapsedGroups: new Set(['session-status:failed']),
      sortBy: 'recent',
      sortDirection: 'desc'
    })

    const headerKeys = recentDesc.filter((row) => row.type === 'header').map((row) => row.key)
    expect(headerKeys).toEqual([
      'session-status:needs-attention',
      'session-status:in-progress',
      'session-status:failed',
      'session-status:idle'
    ])
    const inProgressItem = recentDesc.find(
      (row) => row.type === 'item' && row.sectionKey === 'session-status:in-progress'
    )
    expect(inProgressItem?.type === 'item' ? inProgressItem.projectSessionPaneKeys : null).toEqual([
      'working-early-create-late-update',
      'working-late-create-early-update'
    ])
    expect(
      recentDesc.some((row) => row.type === 'item' && row.sectionKey === 'session-status:failed')
    ).toBe(false)

    const createdDesc = buildStatusSessionRows({
      worktrees: [wtA, wtB],
      sessionRows,
      repoMap,
      collapsedGroups: new Set(),
      sortBy: 'created',
      sortDirection: 'desc'
    })
    const inProgressCreatedDesc = createdDesc.find(
      (row) => row.type === 'item' && row.sectionKey === 'session-status:in-progress'
    )
    expect(
      inProgressCreatedDesc?.type === 'item' ? inProgressCreatedDesc.projectSessionPaneKeys : null
    ).toEqual(['working-late-create-early-update', 'working-early-create-late-update'])
  })
})
