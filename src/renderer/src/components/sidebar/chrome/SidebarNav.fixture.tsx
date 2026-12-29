import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import SidebarNav from './SidebarNav'
import SidebarHeader from './SidebarHeader'

const allNavButtons = {
  ...getDefaultSettings('/home/me'),
  showTasksButton: true,
  showAutomationsButton: true,
  showArtifactsButton: true,
  showSkillsButton: true,
  showPluginsButton: true,
  showMobileButton: true
}

export const navRows = defineFixture({
  width: 288,
  store: { settings: allNavButtons },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})

export const navRowsActive = defineFixture({
  width: 288,
  store: { settings: allNavButtons, activeView: 'automations' },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})

const TERMINAL_FIXTURE_REPO_ID = 'terminal-fixture-repo'
const TERMINAL_FIXTURE_WORKTREE_ID = `${TERMINAL_FIXTURE_REPO_ID}::/fixture/terminal-workspace`

const terminalWorkspaceStore = {
  repos: [
    {
      id: TERMINAL_FIXTURE_REPO_ID,
      path: '/fixture/repo',
      displayName: 'sample-app',
      badgeColor: '#3b82f6',
      addedAt: 0
    }
  ],
  worktreesByRepo: {
    [TERMINAL_FIXTURE_REPO_ID]: [
      {
        id: TERMINAL_FIXTURE_WORKTREE_ID,
        repoId: TERMINAL_FIXTURE_REPO_ID,
        path: '/fixture/terminal-workspace',
        head: 'main',
        branch: 'main',
        isBare: false,
        isMainWorktree: true,
        displayName: 'main',
        comment: '',
        linkedIssue: null,
        linkedLinearIssue: null,
        linkedPR: null,
        isArchived: false,
        isUnread: false,
        isPinned: false,
        sortOrder: 0,
        lastActivityAt: 0
      }
    ]
  },
  activeWorktreeId: TERMINAL_FIXTURE_WORKTREE_ID,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: fixture ids mirror the agent catalog the row renders.
  detectedAgentIds: ['claude', 'codex', 'gemini'] as TuiAgent[],
  isDetectingAgents: false
}

export const terminalModeActive = defineFixture({
  width: 288,
  store: {
    settings: { ...allNavButtons, nativeChatProviders: {} },
    activeView: 'new-session',
    ...terminalWorkspaceStore
  },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  ),
  interact: async (frame) => {
    const button = frame.querySelector<HTMLButtonElement>(
      'button[aria-label="New terminal session"]'
    )
    button?.click()
    for (let i = 0; i < 100; i += 1) {
      if (button?.getAttribute('aria-pressed') === 'true') {
        return
      }
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error('Sidebar terminal fixture timed out waiting for aria-pressed="true"')
  }
})

const allNavButtonsOff = {
  ...getDefaultSettings('/home/me'),
  showTasksButton: false,
  showAutomationsButton: false,
  showArtifactsButton: false,
  showSkillsButton: false,
  showPluginsButton: false,
  showMobileButton: false
}

export const navRowsMinimal = defineFixture({
  width: 288,
  store: { settings: allNavButtonsOff },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})

export const sessionsExpandedNewSessionRow = defineFixture({
  width: 288,
  store: { settings: allNavButtons, groupBy: 'repo', sidebarBody: 'workspaces' },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav newSessionOnly />
      <SidebarHeader
        sessionsExpanded
        onToggleSessionsExpanded={() => {}}
        onWorkspaceBoardMenuOpenChange={() => {}}
      />
    </div>
  )
})
