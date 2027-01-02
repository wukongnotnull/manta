import { defineFixture } from '@/component-fixtures/component-fixture'
import { stubBots } from '@/component-fixtures/fixture-bots'
import { acceptedAgentStatuses } from '@/store/slices/agent-status/status-ownership/accepted-agent-statuses'
import { makeStructuredChatTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import type { AppState } from '@/store/types'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { AgentStatusEntry } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import { folderWorkspaceRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import { worktreeWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import { ConfirmationDialogProvider } from '../../../dismiss/confirmation/confirmation-dialog'
import { ProjectSessionList } from './ProjectSessionList'

const mainWorktree = makeWorktree({
  id: 'repo-manta::/Users/wukong/Documents/manta',
  repoId: 'repo-manta',
  path: '/Users/wukong/Documents/manta',
  displayName: 'main',
  branch: 'refs/heads/main',
  isMainWorktree: true,
  hostId: 'local'
})

const brantWorktree = makeWorktree({
  id: 'repo-manta::/Users/wukong/orca/workspaces/manta/brant',
  repoId: 'repo-manta',
  path: '/Users/wukong/orca/workspaces/manta/brant',
  displayName: 'wukongnotnull/fix-project-name-top',
  branch: 'refs/heads/wukongnotnull/fix-project-name-top',
  isMainWorktree: false,
  hostId: 'local'
})

const sameNameWorktree = makeWorktree({
  id: 'repo-manta::/Users/wukong/orca/workspaces/manta/image-1-5',
  repoId: 'repo-manta',
  path: '/Users/wukong/orca/workspaces/manta/image-1-5',
  displayName: 'image-1-5',
  branch: 'refs/heads/image-1-5',
  isMainWorktree: false,
  hostId: 'local'
})

const longBothWorktree = makeWorktree({
  id: 'repo-manta::/Users/wukong/orca/workspaces/manta/image-1-emulator-changes-browser',
  repoId: 'repo-manta',
  path: '/Users/wukong/orca/workspaces/manta/image-1-emulator-changes-browser',
  displayName: 'wukongnotnull/feat-sidebar-middle-truncate',
  branch: 'refs/heads/wukongnotnull/feat-sidebar-middle-truncate',
  isMainWorktree: false,
  hostId: 'local'
})

const folderWorktree = makeWorktree({
  id: 'folder:notes',
  repoId: folderWorkspaceRepoId('group-notes'),
  path: '/Users/wukong/notes',
  displayName: 'My Notes',
  branch: '',
  isMainWorktree: false,
  hostId: 'local'
})

const worktrees = [
  brantWorktree,
  longBothWorktree,
  sameNameWorktree,
  mainWorktree,
  folderWorktree
] as const

const now = Date.now()
const sessions = [
  {
    id: 'session-running',
    worktreeId: brantWorktree.id,
    agentType: 'claude',
    title: 'Add the running session indicator and verify long title overlap',
    state: 'working',
    toolName: 'Bash',
    toolInput: 'pnpm tc:web',
    startedAt: now - 8 * 60_000
  },
  {
    id: 'session-monitoring',
    worktreeId: longBothWorktree.id,
    agentType: 'codex',
    title: 'Watch the fixture screenshot job',
    state: 'working',
    workingMode: 'monitoring',
    startedAt: now - 14 * 60_000
  },
  {
    id: 'session-interrupted',
    worktreeId: mainWorktree.id,
    agentType: 'antigravity',
    title: '以前台方式重新启动 pnpm dev 开发预览',
    state: 'done',
    interrupted: true,
    startedAt: now - 25 * 60_000
  },
  {
    id: 'session-finished',
    worktreeId: sameNameWorktree.id,
    agentType: 'claude',
    title: 'Review merged sidebar changes',
    state: 'done',
    lastCompletedAssistantMessage:
      'Updated **ProjectSessionRow** with status summary and source metadata.',
    startedAt: now - 32 * 60_000
  },
  {
    id: 'session-waiting',
    worktreeId: folderWorktree.id,
    agentType: 'gemini',
    title: 'Choose a sidebar treatment',
    state: 'waiting',
    startedAt: now - 51 * 60_000
  }
] as const

const unifiedTabsByWorktree = Object.fromEntries(
  worktrees.map((worktree) => {
    const groupId = `group-${worktree.id}`
    const wtTabs = sessions
      .filter((session) => session.worktreeId === worktree.id)
      .map((session, index) =>
        makeStructuredChatTab({
          id: session.id,
          entityId: session.id,
          worktreeId: worktree.id,
          groupId,
          agentSessionAgent: session.agentType,
          label: session.title,
          customLabel: session.title,
          sortOrder: index,
          createdAt: session.startedAt
        })
      )
    return [worktree.id, wtTabs]
  })
)

const groupsByWorktree = Object.fromEntries(
  worktrees.map((worktree) => {
    const groupId = `group-${worktree.id}`
    const wtTabs = unifiedTabsByWorktree[worktree.id] ?? []
    return [
      worktree.id,
      [
        makeTabGroup({
          id: groupId,
          worktreeId: worktree.id,
          activeTabId: wtTabs[0]?.id ?? null,
          tabOrder: wtTabs.map((tab) => tab.id)
        })
      ]
    ]
  })
)

const activeGroupIdByWorktree = Object.fromEntries(
  worktrees.map((worktree) => [worktree.id, `group-${worktree.id}`])
)

const entries: [string, AgentStatusEntry][] = sessions.map((session) => {
  const paneKey = chatPaneKey(session.id)
  return [
    paneKey,
    {
      state: session.state,
      ...(session.state === 'working' && 'workingMode' in session
        ? { workingMode: session.workingMode }
        : {}),
      ...('toolName' in session
        ? { toolName: session.toolName, toolInput: session.toolInput }
        : {}),
      ...('interrupted' in session
        ? {
            interrupted: true as const,
            mainAgent: {
              state: 'done' as const,
              outcome: 'cancellation' as const,
              stateStartedAt: now - 10_000
            }
          }
        : {}),
      ...('lastCompletedAssistantMessage' in session
        ? { lastCompletedAssistantMessage: session.lastCompletedAssistantMessage }
        : {}),
      prompt: session.title,
      updatedAt: now - 30_000,
      stateStartedAt: session.startedAt,
      agentType: session.agentType,
      paneKey,
      tabId: session.id,
      worktreeId: session.worktreeId,
      stateHistory: [],
      structuredHostOwned: true
    }
  ]
})

const store: Partial<AppState> = {
  activeView: 'terminal',
  activeWorktreeId: brantWorktree.id,
  activeWorkspaceKey: worktreeWorkspaceKey(brantWorktree.id),
  activeTabType: 'agent-session',
  activeTabId: sessions[0].id,
  unifiedTabsByWorktree,
  groupsByWorktree,
  activeGroupIdByWorktree,
  agentStatusByPaneKey: acceptedAgentStatuses(entries),
  acknowledgedAgentsByPaneKey: Object.fromEntries(
    entries.map(([paneKey], index) => [paneKey, index === 3 ? 0 : now])
  )
}

export const runningDots = defineFixture({
  width: 300,
  store,
  setup: () => stubBots([]),
  render: () => (
    <ConfirmationDialogProvider>
      <div className="bg-worktree-sidebar py-1 text-worktree-sidebar-foreground">
        <ProjectSessionList worktrees={worktrees} />
      </div>
    </ConfirmationDialogProvider>
  )
})

const terminalLaunchTabId = 'terminal-launch-devin'
const terminalLaunchLeafId = '11111111-1111-4111-8111-111111111111'
const terminalLaunchPaneKey = `${terminalLaunchTabId}:${terminalLaunchLeafId}`
const terminalWorkingTabId = 'terminal-launch-claude'
const terminalWorkingLeafId = '22222222-2222-4222-8222-222222222222'
const terminalWorkingPaneKey = `${terminalWorkingTabId}:${terminalWorkingLeafId}`

const terminalLaunchStore: Partial<AppState> = {
  activeView: 'terminal',
  activeWorktreeId: mainWorktree.id,
  activeWorkspaceKey: worktreeWorkspaceKey(mainWorktree.id),
  activeTabType: 'terminal',
  activeTabId: terminalLaunchTabId,
  tabsByWorktree: {
    [mainWorktree.id]: [
      {
        id: terminalLaunchTabId,
        ptyId: 'pty-devin-1',
        worktreeId: mainWorktree.id,
        title: 'Devin',
        defaultTitle: 'Terminal 1',
        customTitle: null,
        color: null,
        sortOrder: 0,
        createdAt: now - 5_000
      },
      {
        id: terminalWorkingTabId,
        ptyId: 'pty-claude-1',
        worktreeId: mainWorktree.id,
        title: 'Claude Code',
        defaultTitle: 'Terminal 2',
        customTitle: null,
        color: null,
        sortOrder: 1,
        createdAt: now - 10_000
      }
    ]
  },
  ptyIdsByTabId: {
    [terminalLaunchTabId]: ['pty-devin-1'],
    [terminalWorkingTabId]: ['pty-claude-1']
  },
  terminalLayoutsByTabId: {
    [terminalLaunchTabId]: {
      root: { type: 'leaf', leafId: terminalLaunchLeafId },
      activeLeafId: terminalLaunchLeafId,
      expandedLeafId: null
    },
    [terminalWorkingTabId]: {
      root: { type: 'leaf', leafId: terminalWorkingLeafId },
      activeLeafId: terminalWorkingLeafId,
      expandedLeafId: null
    }
  },
  unifiedTabsByWorktree: {
    [mainWorktree.id]: [
      {
        id: terminalLaunchTabId,
        entityId: terminalLaunchTabId,
        worktreeId: mainWorktree.id,
        groupId: `group-${mainWorktree.id}`,
        contentType: 'terminal',
        label: 'Terminal 1',
        customLabel: null,
        color: null,
        sortOrder: 0,
        createdAt: now - 5_000
      },
      {
        id: terminalWorkingTabId,
        entityId: terminalWorkingTabId,
        worktreeId: mainWorktree.id,
        groupId: `group-${mainWorktree.id}`,
        contentType: 'terminal',
        label: 'Terminal 2',
        customLabel: null,
        color: null,
        sortOrder: 1,
        createdAt: now - 10_000
      }
    ]
  },
  groupsByWorktree: {
    [mainWorktree.id]: [
      makeTabGroup({
        id: `group-${mainWorktree.id}`,
        worktreeId: mainWorktree.id,
        activeTabId: terminalLaunchTabId,
        tabOrder: [terminalLaunchTabId, terminalWorkingTabId]
      })
    ]
  },
  activeGroupIdByWorktree: {
    [mainWorktree.id]: `group-${mainWorktree.id}`
  },
  agentStatusByPaneKey: acceptedAgentStatuses([
    [
      terminalLaunchPaneKey,
      {
        state: 'done',
        sessionBoundary: true,
        prompt: '',
        updatedAt: now - 2_000,
        stateStartedAt: now - 5_000,
        agentType: 'devin',
        paneKey: terminalLaunchPaneKey,
        tabId: terminalLaunchTabId,
        worktreeId: mainWorktree.id,
        stateHistory: []
      }
    ],
    [
      terminalWorkingPaneKey,
      {
        state: 'working',
        prompt: '',
        updatedAt: now - 1_000,
        stateStartedAt: now - 10_000,
        agentType: 'claude',
        paneKey: terminalWorkingPaneKey,
        tabId: terminalWorkingTabId,
        worktreeId: mainWorktree.id,
        stateHistory: []
      }
    ]
  ]),
  acknowledgedAgentsByPaneKey: {
    [terminalLaunchPaneKey]: now,
    [terminalWorkingPaneKey]: now
  }
}

export const terminalLaunch = defineFixture({
  width: 300,
  store: terminalLaunchStore,
  setup: () => stubBots([]),
  render: () => (
    <ConfirmationDialogProvider>
      <div className="bg-worktree-sidebar py-1 text-worktree-sidebar-foreground">
        <ProjectSessionList worktrees={[mainWorktree]} />
      </div>
    </ConfirmationDialogProvider>
  )
})
