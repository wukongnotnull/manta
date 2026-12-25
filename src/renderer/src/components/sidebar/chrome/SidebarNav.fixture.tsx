import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import SidebarNav from './SidebarNav'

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
  detectedAgentIds: ['claude', 'codex', 'gemini'] as TuiAgent[],
  isDetectingAgents: false
}

export const terminalMenuOpen = defineFixture({
  width: 820,
  store: {
    settings: { ...allNavButtons, nativeChatProviders: {} },
    ...terminalWorkspaceStore
  },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  ),
  interact: async (frame) => {
    const click = (element: Element | null | undefined): void => {
      element?.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })
      )
      element?.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }))
    }
    const waitFor = async (query: string): Promise<Element> => {
      for (let i = 0; i < 200; i += 1) {
        const found = frame.ownerDocument.querySelector(query)
        if (found) {
          return found
        }
        await new Promise((resolve) => setTimeout(resolve, 25))
      }
      throw new Error(`Sidebar terminal fixture timed out waiting for ${query}`)
    }
    click(frame.querySelector('button[aria-label="New terminal session"]'))
    await waitFor('[role="menu"]')
    const rows = [...frame.ownerDocument.querySelectorAll('[data-agent-launch-row]')]
    const gemini = rows.find((row) => row.textContent?.includes('Gemini'))
    click(gemini?.querySelector('button'))
    await waitFor('[data-agent-launch-card] [contenteditable]')
    await new Promise((resolve) => setTimeout(resolve, 200))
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
