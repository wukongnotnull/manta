import { describe, expect, it } from 'vitest'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { Translate } from '@/i18n/use-translate'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { folderWorkspaceRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { AgentStatusEntry } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import type { TerminalTab } from '../../../../../../shared/workspace-layout/terminal-tab-types'
import {
  resolveProjectSessionPrimaryTitle,
  resolveProjectSessionRowPresentation,
  splitMiddleTruncateLabel
} from './project-session-row-presentation'

const passthroughTranslate: Translate = (_key, fallback) => fallback

function makeRow(overrides?: {
  state?: DashboardAgentRow['state']
  agentType?: DashboardAgentRow['agentType']
  entry?: Partial<AgentStatusEntry>
}): DashboardAgentRow {
  const entry: AgentStatusEntry = {
    state: 'done',
    prompt: 'Fix the sidebar layout',
    updatedAt: 1000,
    stateStartedAt: 900,
    agentType: overrides?.agentType ?? 'claude',
    paneKey: 'chat:1',
    tabId: 'tab-1',
    worktreeId: 'repo::/manta/image-1-5',
    stateHistory: [],
    ...overrides?.entry
  }
  const tab: TerminalTab = {
    id: 'tab-1',
    ptyId: null,
    worktreeId: entry.worktreeId ?? 'repo::/manta/image-1-5',
    title: 'Fix sidebar',
    defaultTitle: 'Terminal',
    customTitle: null,
    color: null,
    sortOrder: 0,
    createdAt: 0
  }
  return {
    paneKey: entry.paneKey,
    entry,
    tab,
    agentType: entry.agentType ?? 'claude',
    rowSource: 'live',
    state: overrides?.state ?? 'done',
    startedAt: entry.stateStartedAt
  }
}

describe('resolveProjectSessionPrimaryTitle', () => {
  it('falls back to prompt or agent label when a terminal launch has no conversation name yet', () => {
    expect(
      resolveProjectSessionPrimaryTitle({
        conversationName: null,
        promptText: '',
        agentType: 'claude'
      })
    ).toBe('Claude')
    expect(
      resolveProjectSessionPrimaryTitle({
        conversationName: null,
        promptText: '   ',
        agentType: 'codex'
      })
    ).toBe('Codex')
    expect(
      resolveProjectSessionPrimaryTitle({
        conversationName: '   ',
        promptText: 'Fix the sidebar',
        agentType: 'devin'
      })
    ).toBe('Fix the sidebar')
    expect(
      resolveProjectSessionPrimaryTitle({
        conversationName: null,
        promptText: '',
        agentType: 'unknown'
      })
    ).toBe('Agent')
    expect(
      resolveProjectSessionPrimaryTitle({
        conversationName: 'Fix the sidebar',
        promptText: '',
        agentType: 'claude'
      })
    ).toBe('Fix the sidebar')
  })
})

describe('resolveProjectSessionRowPresentation', () => {
  it('prioritizes verdict, tool preview, assistant reply, active state, and fallback prompt', () => {
    const worktree = makeWorktree({
      id: 'repo-manta::/Users/wukong/orca/workspaces/manta/brant',
      repoId: 'repo-manta',
      path: '/Users/wukong/orca/workspaces/manta/brant',
      displayName: 'wukongnotnull/fix-project-name-top',
      branch: 'refs/heads/wukongnotnull/fix-project-name-top'
    })

    const interrupted = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'done',
        entry: {
          state: 'done',
          interrupted: true,
          mainAgent: { state: 'done', outcome: 'cancellation', stateStartedAt: 1000 },
          lastAssistantMessage: 'Old reply should not hide interruption'
        }
      }),
      worktree,
      primaryTitle: 'Restart dev preview',
      promptText: 'Restart pnpm dev',
      t: passthroughTranslate
    })
    expect(interrupted.statusSummary).toBe('Interrupted by user')
    expect(interrupted.needsAttention).toBe(false)

    const runningTool = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'working',
        entry: {
          state: 'working',
          toolName: 'Bash',
          toolInput: 'pnpm tc:web',
          lastAssistantMessage: 'Checking types'
        }
      }),
      worktree,
      primaryTitle: 'Check web types',
      promptText: 'Run web typecheck',
      t: passthroughTranslate
    })
    expect(runningTool.statusSummary).toBe('Bash: pnpm tc:web')

    const assistantReply = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'done',
        entry: {
          state: 'done',
          lastCompletedAssistantMessage:
            'Updated **sidebar** in [ProjectSessionList.tsx](file:///tmp/a.tsx) with `AgentTypeIcon`.'
        }
      }),
      worktree,
      primaryTitle: 'Update sidebar rows',
      promptText: 'Optimize session list',
      t: passthroughTranslate
    })
    expect(assistantReply.statusSummary).toBe(
      'Updated sidebar in ProjectSessionList.tsx with AgentTypeIcon.'
    )

    const waitingState = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'waiting',
        entry: { state: 'waiting' }
      }),
      worktree,
      primaryTitle: 'Choose layout',
      promptText: 'Choose layout',
      t: passthroughTranslate
    })
    expect(waitingState.statusSummary).toBe('Waiting for input')
    expect(waitingState.needsAttention).toBe(true)

    const monitoringState = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'working',
        entry: {
          state: 'working',
          workingMode: 'monitoring',
          toolName: 'Bash',
          toolInput: 'stale command'
        }
      }),
      worktree,
      primaryTitle: 'Watch CI build',
      promptText: 'Watch CI build',
      t: passthroughTranslate
    })
    expect(monitoringState.statusSummary).toBe('Monitoring background tasks')

    const promptFallback = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'done',
        entry: { state: 'done' }
      }),
      worktree,
      primaryTitle: 'Git Worktree Count Query',
      promptText: 'Count active worktrees',
      t: passthroughTranslate
    })
    expect(promptFallback.statusSummary).toBe('Count active worktrees')

    const emptyLaunch = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'idle',
        entry: { state: 'working', prompt: '' }
      }),
      worktree,
      primaryTitle: 'Claude',
      promptText: '',
      t: passthroughTranslate
    })
    expect(emptyLaunch.statusSummary).toBe('Idle')

    const sessionBoundaryLaunch = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'done',
        entry: { state: 'done', prompt: '', sessionBoundary: true }
      }),
      worktree,
      primaryTitle: 'Devin',
      promptText: '',
      t: passthroughTranslate
    })
    expect(sessionBoundaryLaunch.statusSummary).toBe('Idle')

    const emptyDoneTurn = resolveProjectSessionRowPresentation({
      row: makeRow({
        state: 'done',
        entry: { state: 'done', prompt: '' }
      }),
      worktree,
      primaryTitle: 'Claude',
      promptText: '',
      t: passthroughTranslate
    })
    expect(emptyDoneTurn.statusSummary).toBe('Done')
  })

  it('extracts cross-platform worktree name and branch name, preserving both when identical', () => {
    const distinct = resolveProjectSessionRowPresentation({
      row: makeRow(),
      worktree: makeWorktree({
        id: 'repo-manta::C:\\Users\\dev\\workspaces\\manta\\brant',
        repoId: 'repo-manta',
        path: 'C:\\Users\\dev\\workspaces\\manta\\brant\\',
        displayName: 'wukongnotnull/fix-project-name-top',
        branch: 'refs/heads/wukongnotnull/fix-project-name-top'
      }),
      primaryTitle: 'Fix header',
      promptText: 'Fix header',
      t: passthroughTranslate
    })
    expect(distinct.worktreeName).toBe('brant')
    expect(distinct.branchName).toBe('wukongnotnull/fix-project-name-top')
    expect(distinct.isFolderWorkspace).toBe(false)

    const sameName = resolveProjectSessionRowPresentation({
      row: makeRow(),
      worktree: makeWorktree({
        id: 'repo-manta::/Users/wukong/orca/workspaces/manta/image-1-5',
        repoId: 'repo-manta',
        path: '/Users/wukong/orca/workspaces/manta/image-1-5',
        displayName: 'image-1-5',
        branch: 'refs/heads/image-1-5'
      }),
      primaryTitle: 'Polish rows',
      promptText: 'Polish rows',
      t: passthroughTranslate
    })
    expect(sameName.worktreeName).toBe('image-1-5')
    expect(sameName.branchName).toBe('image-1-5')
    expect(sameName.isFolderWorkspace).toBe(false)

    const folderWorkspace = resolveProjectSessionRowPresentation({
      row: makeRow(),
      worktree: makeWorktree({
        id: 'folder:notes',
        repoId: folderWorkspaceRepoId('group-1'),
        path: '/Users/wukong/notes',
        displayName: 'My Notes',
        branch: ''
      }),
      primaryTitle: 'Summarize notes',
      promptText: 'Summarize notes',
      t: passthroughTranslate
    })
    expect(folderWorkspace.worktreeName).toBe('My Notes')
    expect(folderWorkspace.branchName).toBeNull()
    expect(folderWorkspace.isFolderWorkspace).toBe(true)

    const folderRepo = resolveProjectSessionRowPresentation({
      row: makeRow(),
      worktree: makeWorktree({
        id: 'repo-folder::/Users/wukong/wanka',
        repoId: 'repo-folder',
        path: '/Users/wukong/wanka',
        displayName: '万卡',
        branch: ''
      }),
      isFolderRepo: true,
      primaryTitle: 'Antigravity Chat',
      promptText: 'Antigravity Chat',
      t: passthroughTranslate
    })
    expect(folderRepo.worktreeName).toBe('万卡')
    expect(folderRepo.branchName).toBeNull()
    expect(folderRepo.isFolderWorkspace).toBe(true)
  })
})

describe('splitMiddleTruncateLabel', () => {
  it('keeps short labels whole and splits long labels preserving trailing characters', () => {
    expect(splitMiddleTruncateLabel('main')).toEqual({ head: 'main', tail: '' })
    expect(splitMiddleTruncateLabel('image-1-5')).toEqual({ head: 'image-1-5', tail: '' })
    expect(splitMiddleTruncateLabel('wukongnotnull/fix-project-name-top')).toEqual({
      head: 'wukongnotnull/fix-project-n',
      tail: 'ame-top'
    })
    expect(splitMiddleTruncateLabel('image-1-emulator-changes-browser')).toEqual({
      head: 'image-1-emulator-changes-',
      tail: 'browser'
    })
    expect(splitMiddleTruncateLabel('功能分支🚀非常长的工作区名称测试')).toEqual({
      head: '功能分支🚀非常长的工作区',
      tail: '名称测试'
    })
  })
})
