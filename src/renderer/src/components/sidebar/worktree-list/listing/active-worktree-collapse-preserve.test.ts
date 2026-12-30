import { describe, expect, it } from 'vitest'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { acceptedAgentStatuses } from '@/store/slices/agent-status/status-ownership/accepted-agent-statuses'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import { getFocusedAgentPaneKeyForWorktree } from '../../workspace-card/activity/focused-agent-row-highlight'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { mergeProjectSessionRows } from './project-session-rows'
import type { RenderRow } from './render-row'
import {
  hasVisibleRootSessionForPaneKey,
  preserveActiveWorktreeInCollapsedRows,
  resolveCollapsePreserveWorktreeId,
  selectVisibleProjectSessionRows
} from './active-worktree-collapse-preserve'

function makeWorktree(id: string, displayName: string): Worktree {
  return {
    id,
    repoId: 'repo-manta',
    path: `/repos/manta/${displayName}`,
    branch: `refs/heads/${displayName}`,
    head: 'abc',
    isBare: false,
    isMainWorktree: displayName === 'main',
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    comment: '',
    isUnread: false,
    isPinned: false,
    displayName,
    sortOrder: 0,
    lastActivityAt: 0,
    hostId: 'local'
  }
}

function makeSessionRow(paneKey: string, worktreeId: string, depth: 0 | 1 = 0): DashboardAgentRow {
  return {
    paneKey,
    agentType: 'claude',
    rowSource: 'live',
    state: 'done',
    startedAt: 1,
    ...(depth > 0
      ? {
          lineage: {
            depth,
            parentPaneKey: 'parent',
            isFirstSibling: true,
            isLastSibling: true,
            childCount: 0
          }
        }
      : {}),
    tab: {
      id: paneKey,
      ptyId: null,
      worktreeId,
      title: paneKey,
      customTitle: null,
      color: null,
      createdAt: 1,
      sortOrder: 0
    },
    entry: {
      paneKey,
      state: 'done',
      prompt: paneKey,
      updatedAt: 1,
      stateStartedAt: 1,
      stateHistory: []
    }
  }
}

describe('active-worktree-collapse-preserve', () => {
  it('suppresses collapse preservation outside terminal view or without a focused root session in repo mode', () => {
    expect(
      resolveCollapsePreserveWorktreeId({
        activeView: 'new-session',
        worktreeId: 'wt-main',
        groupBy: 'repo',
        hasFocusedProjectSession: true
      })
    ).toBeNull()

    expect(
      resolveCollapsePreserveWorktreeId({
        activeView: 'settings',
        worktreeId: 'wt-main',
        groupBy: 'repo',
        hasFocusedProjectSession: true
      })
    ).toBeNull()

    expect(
      resolveCollapsePreserveWorktreeId({
        activeView: 'terminal',
        worktreeId: 'wt-main',
        groupBy: 'repo',
        hasFocusedProjectSession: false
      })
    ).toBeNull()

    expect(
      resolveCollapsePreserveWorktreeId({
        activeView: 'terminal',
        worktreeId: 'wt-main',
        groupBy: 'repo',
        hasFocusedProjectSession: true
      })
    ).toBe('wt-main')

    expect(
      resolveCollapsePreserveWorktreeId({
        activeView: 'terminal',
        worktreeId: 'wt-main',
        groupBy: 'pr-status',
        hasFocusedProjectSession: false
      })
    ).toBe('wt-main')
  })

  it('never falls back to all sessions when preserveFocusedSessionOnly is active', () => {
    const first = makeSessionRow('chat:s1', 'wt-main')
    const second = makeSessionRow('chat:s2', 'wt-main')
    const child = makeSessionRow('chat:sub', 'wt-main', 1)

    expect(selectVisibleProjectSessionRows([first, second], true, null)).toEqual([])
    expect(selectVisibleProjectSessionRows([first, second], true, 'chat:missing')).toEqual([])
    expect(selectVisibleProjectSessionRows([first, second], true, 'chat:s2')).toEqual([second])
    expect(selectVisibleProjectSessionRows([first, second], false, null)).toEqual([first, second])

    expect(hasVisibleRootSessionForPaneKey([first, child], 'chat:sub')).toBe(false)
    expect(hasVisibleRootSessionForPaneKey([first, child], 'chat:s1')).toBe(true)
    expect(hasVisibleRootSessionForPaneKey([first, child], null)).toBe(false)
  })

  it('keeps only the focused worktree subgroup path when a multi-worktree repo is collapsed', () => {
    const mainWt = makeWorktree('wt-main', 'main')
    const featWt = makeWorktree('wt-feat', 'feat')
    const baseRows: RenderRow[] = [
      {
        type: 'header',
        key: 'project:repo:repo-manta',
        collapseKey: 'project:repo:repo-manta',
        label: 'manta',
        count: 2,
        icon: { kind: 'project' },
        projectGroupDepth: 0
      },
      {
        type: 'item',
        rowKey: 'wt-main',
        sectionKey: 'project:repo:repo-manta',
        worktree: mainWt,
        repo: undefined,
        depth: 0,
        groupDepth: 0,
        isLastLineageChild: false,
        lineageChildCount: 0
      },
      {
        type: 'item',
        rowKey: 'wt-feat',
        sectionKey: 'project:repo:repo-manta',
        worktree: featWt,
        repo: undefined,
        depth: 0,
        groupDepth: 0,
        isLastLineageChild: false,
        lineageChildCount: 0
      }
    ]
    const merged = mergeProjectSessionRows(baseRows, 'repo', new Set())
    const preserved = preserveActiveWorktreeInCollapsedRows({
      rows: merged,
      hiddenKeys: new Set(['project:repo:repo-manta']),
      pathKeys: new Set(['project:repo:repo-manta', 'worktree-subgroup:local|wt-main']),
      activeIdentity: 'local|wt-main'
    })

    expect(
      preserved.map((row) =>
        row.type === 'header'
          ? `header:${row.key}`
          : row.type === 'item'
            ? `item:${row.worktree.id}:focusedOnly=${Boolean(row.preserveFocusedSessionOnly)}`
            : row.type
      )
    ).toEqual([
      'header:project:repo:repo-manta',
      'header:worktree-subgroup:local|wt-main',
      'item:wt-main:focusedOnly=true'
    ])
  })

  it('returns null focused pane key for non-terminal views like new-session and settings', () => {
    const paneKey = chatPaneKey('session-1')
    const baseState = {
      activeWorktreeId: 'wt-main',
      activeTabType: 'agent-session' as const,
      activeTabId: 'session-1',
      getActiveTab: () => ({
        id: 'session-1',
        entityId: 'session-1',
        worktreeId: 'wt-main',
        groupId: 'g',
        contentType: 'agent-session' as const,
        label: 'Session 1',
        customLabel: null,
        color: null,
        sortOrder: 0,
        createdAt: 1
      }),
      tabsByWorktree: {},
      terminalLayoutsByTabId: {},
      agentStatusByPaneKey: acceptedAgentStatuses([
        [
          paneKey,
          {
            paneKey,
            state: 'done',
            prompt: 'Session 1',
            updatedAt: 1,
            stateStartedAt: 1,
            stateHistory: []
          }
        ]
      ]),
      migrationUnsupportedByPtyId: {}
    }

    expect(
      getFocusedAgentPaneKeyForWorktree({ ...baseState, activeView: 'new-session' }, 'wt-main')
    ).toBeNull()
    expect(
      getFocusedAgentPaneKeyForWorktree({ ...baseState, activeView: 'settings' }, 'wt-main')
    ).toBeNull()
    expect(
      getFocusedAgentPaneKeyForWorktree({ ...baseState, activeView: 'tasks' }, 'wt-main')
    ).toBeNull()
    expect(
      getFocusedAgentPaneKeyForWorktree({ ...baseState, activeView: 'terminal' }, 'wt-main')
    ).toBe(paneKey)
  })
})
