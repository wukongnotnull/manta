import { defineFixture } from '@/component-fixtures/component-fixture'
import { acceptedAgentStatuses } from '@/store/slices/agent-status/status-ownership/accepted-agent-statuses'
import { makeStructuredChatTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import type { AppState } from '@/store/types'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { AgentStatusEntry } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import { worktreeWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import { ConfirmationDialogProvider } from '../../../dismiss/confirmation/confirmation-dialog'
import { ProjectSessionList } from './ProjectSessionList'

const worktree = makeWorktree({
  id: 'repo-manta::/manta',
  repoId: 'repo-manta',
  path: '/manta',
  displayName: 'main',
  isMainWorktree: true,
  hostId: 'local'
})

const now = Date.now()
const sessions = [
  {
    id: 'session-running',
    title: 'Add the running session indicator',
    state: 'working',
    startedAt: now - 8 * 60_000
  },
  {
    id: 'session-monitoring',
    title: 'Watch the fixture screenshot job',
    state: 'working',
    workingMode: 'monitoring',
    startedAt: now - 14 * 60_000
  },
  {
    id: 'session-finished',
    title: 'Review merged sidebar changes',
    state: 'done',
    startedAt: now - 32 * 60_000
  },
  {
    id: 'session-waiting',
    title: 'Choose a sidebar treatment',
    state: 'waiting',
    startedAt: now - 51 * 60_000
  }
] as const

const groupId = `group-${worktree.id}`
const tabs = sessions.map((session, index) =>
  makeStructuredChatTab({
    id: session.id,
    entityId: session.id,
    worktreeId: worktree.id,
    groupId,
    agentSessionAgent: 'claude',
    label: session.title,
    customLabel: session.title,
    sortOrder: index,
    createdAt: session.startedAt
  })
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
      prompt: session.title,
      updatedAt: now - 30_000,
      stateStartedAt: session.startedAt,
      agentType: 'claude',
      paneKey,
      tabId: session.id,
      worktreeId: worktree.id,
      stateHistory: [],
      structuredHostOwned: true
    }
  ]
})

const store: Partial<AppState> = {
  activeView: 'terminal',
  activeWorktreeId: worktree.id,
  activeWorkspaceKey: worktreeWorkspaceKey(worktree.id),
  activeTabType: 'agent-session',
  activeTabId: sessions[0].id,
  unifiedTabsByWorktree: { [worktree.id]: tabs },
  groupsByWorktree: {
    [worktree.id]: [
      makeTabGroup({
        id: groupId,
        worktreeId: worktree.id,
        activeTabId: sessions[0].id,
        tabOrder: tabs.map((tab) => tab.id)
      })
    ]
  },
  activeGroupIdByWorktree: { [worktree.id]: groupId },
  agentStatusByPaneKey: acceptedAgentStatuses(entries),
  acknowledgedAgentsByPaneKey: Object.fromEntries(
    entries.map(([paneKey], index) => [paneKey, index === 2 ? 0 : now])
  )
}

export const runningDots = defineFixture({
  width: 300,
  store,
  render: () => (
    <ConfirmationDialogProvider>
      <div className="bg-worktree-sidebar py-1 text-worktree-sidebar-foreground">
        <ProjectSessionList worktrees={[worktree]} />
      </div>
    </ConfirmationDialogProvider>
  )
})
