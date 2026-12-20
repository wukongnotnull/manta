// "Reveal current session" in Manta's project-session sidebar: unfolds collapsed projects,
// finds sessions across secondary worktrees, scrolls to the active session row, and glows it.
import React from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { stubBots } from '../../component-fixtures/fixture-bots'
import { useAppStore } from '@/store'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { makeStructuredChatTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { acceptedAgentStatuses } from '@/store/slices/agent-status/status-ownership/accepted-agent-statuses'
import { chatPaneKey } from '../../../../shared/agent-session/view/structured-agent-session-projection'
import type { AgentStatusEntry } from '../../../../shared/agent-status/contracts/agent-status-types'
import type { Repo } from '../../../../shared/repository/repo-types'
import { buildWorkspaceRows } from '../../../../shared/sidebar-list/feed-facts/workspace-rows'
import {
  SIDEBAR_INPUTS_SCHEMA_VERSION,
  SIDEBAR_INPUTS_SEMANTICS_VERSION
} from '../../../../shared/sidebar-list/feed/sidebar-inputs-feed-contract'
import type { AppState } from '@/store/types'
import { worktreeWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import type { VirtualizedScrollAnchor } from '@/lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import { ConfirmationDialogProvider } from '../dismiss/confirmation/confirmation-dialog'
import { ScrollToCurrentWorkspaceToolbarButton } from './worktree-list/navigation/ScrollToCurrentWorkspaceToolbarButton'
import { WorktreeListGate } from './worktree-list/listing/WorktreeListGate'

function makeRepo(id: string, displayName: string): Repo {
  return {
    id,
    path: `/${displayName}`,
    displayName,
    badgeColor: '#6366f1',
    addedAt: 1,
    executionHostId: 'local'
  }
}

function holdRevealGlow(): void {
  const style = document.createElement('style')
  style.textContent =
    '.scroll-to-current-workspace-reveal-highlight::before { animation: none !important; opacity: 1 !important; transform: none !important; }'
  document.head.append(style)
}

function ProjectSessionsScene(): React.JSX.Element {
  const scrollOffsetRef = React.useRef(0)
  const scrollAnchorRef = React.useRef<VirtualizedScrollAnchor>(null)
  return (
    <ConfirmationDialogProvider>
      <div
        className="flex flex-col bg-worktree-sidebar text-worktree-sidebar-foreground"
        style={{ height: 340 }}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <WorktreeListGate
            visible
            scrollOffsetRef={scrollOffsetRef}
            scrollAnchorRef={scrollAnchorRef}
          />
        </div>
        <div className="flex items-center justify-end border-t border-worktree-sidebar-border px-2 py-1.5">
          <ScrollToCurrentWorkspaceToolbarButton />
        </div>
      </div>
    </ConfirmationDialogProvider>
  )
}

function buildStore(): Partial<AppState> {
  const now = Date.now()
  const repos = [
    makeRepo('repo-alpha', 'alpha'),
    makeRepo('repo-beta', 'beta'),
    makeRepo('repo-gamma', 'gamma')
  ]
  const alphaMain = makeWorktree({
    id: 'repo-alpha::/alpha',
    repoId: 'repo-alpha',
    path: '/alpha',
    displayName: 'main',
    isMainWorktree: true,
    hostId: 'local'
  })
  const betaMain = makeWorktree({
    id: 'repo-beta::/beta',
    repoId: 'repo-beta',
    path: '/beta',
    displayName: 'main',
    isMainWorktree: true,
    hostId: 'local'
  })
  const gammaMain = makeWorktree({
    id: 'repo-gamma::/gamma',
    repoId: 'repo-gamma',
    path: '/gamma',
    displayName: 'main',
    isMainWorktree: true,
    hostId: 'local'
  })
  const gammaFeat = makeWorktree({
    id: 'repo-gamma::/gamma-feat',
    repoId: 'repo-gamma',
    path: '/gamma-feat',
    displayName: 'fix-reveal',
    isMainWorktree: false,
    hostId: 'local'
  })

  const unifiedTabsByWorktree: AppState['unifiedTabsByWorktree'] = {}
  const groupsByWorktree: AppState['groupsByWorktree'] = {}
  const activeGroupIdByWorktree: AppState['activeGroupIdByWorktree'] = {}
  const entries: [string, AgentStatusEntry][] = []

  const addSessions = (worktreeId: string, titles: string[], activeIndex?: number): void => {
    const tabs = titles.map((title, index) => {
      const sessionId = `${worktreeId}-session-${index}`
      const paneKey = chatPaneKey(sessionId)
      entries.push([
        paneKey,
        {
          state: 'done',
          prompt: title,
          updatedAt: now - index * 60_000,
          stateStartedAt: now - index * 60_000,
          agentType: 'claude',
          paneKey,
          tabId: sessionId,
          worktreeId,
          stateHistory: [],
          structuredHostOwned: true
        }
      ])
      return makeStructuredChatTab({
        id: sessionId,
        entityId: sessionId,
        worktreeId,
        groupId: `group-${worktreeId}`,
        agentSessionAgent: 'claude',
        label: title,
        customLabel: title,
        sortOrder: index
      })
    })
    unifiedTabsByWorktree[worktreeId] = tabs
    const activeTab = tabs[activeIndex ?? 0]!
    groupsByWorktree[worktreeId] = [
      makeTabGroup({
        id: `group-${worktreeId}`,
        worktreeId,
        activeTabId: activeTab.id,
        tabOrder: tabs.map((tab) => tab.id)
      })
    ]
    activeGroupIdByWorktree[worktreeId] = `group-${worktreeId}`
  }

  addSessions(
    alphaMain.id,
    Array.from({ length: 6 }, (_, index) => `Alpha session ${index + 1}`)
  )
  addSessions(
    betaMain.id,
    Array.from({ length: 6 }, (_, index) => `Beta session ${index + 1}`)
  )
  addSessions(gammaMain.id, ['Gamma main setup', 'Gamma main lint'])
  addSessions(gammaFeat.id, ['Older branch session', 'Fix reveal current button'], 1)

  return {
    repos,
    worktreesByRepo: {
      'repo-alpha': [alphaMain],
      'repo-beta': [betaMain],
      'repo-gamma': [gammaMain, gammaFeat]
    },
    groupBy: 'repo',
    startupWorktreeRefreshCompleted: true,
    activeView: 'terminal',
    activeWorktreeId: gammaFeat.id,
    activeWorkspaceKey: worktreeWorkspaceKey(gammaFeat.id),
    activeWorkspaceExecutionHostId: 'local',
    activeTabType: 'agent-session',
    activeTabId: `${gammaFeat.id}-session-1`,
    unifiedTabsByWorktree,
    groupsByWorktree,
    activeGroupIdByWorktree,
    agentStatusByPaneKey: acceptedAgentStatuses(entries),
    collapsedGroups: new Set(['project:repo:repo-gamma'])
  }
}

const FIXTURE_DATA = buildStore()

function stubSidebarFeed(): void {
  stubBots([])
  if (FIXTURE_DATA.agentStatusByPaneKey) {
    useAppStore.setState({
      unifiedTabsByWorktree: FIXTURE_DATA.unifiedTabsByWorktree,
      groupsByWorktree: FIXTURE_DATA.groupsByWorktree,
      activeGroupIdByWorktree: FIXTURE_DATA.activeGroupIdByWorktree,
      agentStatusByPaneKey: FIXTURE_DATA.agentStatusByPaneKey
    })
  }
  const allWorktrees = Object.values(FIXTURE_DATA.worktreesByRepo ?? {}).flat()
  const workspaceRows = buildWorkspaceRows({
    worktrees: allWorktrees,
    folderWorkspaces: [],
    repos: FIXTURE_DATA.repos ?? [],
    lineageById: {}
  })
  const runtime = window.api.runtime
  const call = runtime.call.bind(runtime)
  Reflect.set(window.api, 'runtime', {
    ...runtime,
    onSidebarInputsChanged: () => () => {},
    call: async (request: Parameters<typeof call>[0]) =>
      request.method === 'sidebarInputs.read'
        ? {
            ok: true,
            result: {
              generation: 'fixture-gen',
              revision: 1,
              schemaVersion: SIDEBAR_INPUTS_SCHEMA_VERSION,
              semanticsVersion: SIDEBAR_INPUTS_SEMANTICS_VERSION,
              kind: 'snapshot',
              from: null,
              domains: {
                workspaces: {
                  upserts: Object.fromEntries(workspaceRows),
                  removals: [],
                  parts: {}
                }
              },
              next: null
            }
          }
        : call(request)
  })
}

/** A session in a non-first worktree of a collapsed project below the fold: Reveal unfolds, scrolls to it, and glows. */
export const secondaryWorktreeSessionRevealed = defineFixture({
  width: 300,
  store: FIXTURE_DATA,
  setup: stubSidebarFeed,
  render: () => <ProjectSessionsScene />,
  interact: async (frame) => {
    await new Promise((resolve) => setTimeout(resolve, 250))
    holdRevealGlow()
    const button = frame.querySelector<HTMLButtonElement>('button[aria-label^="Reveal"]')
    if (!button) {
      throw new Error('Reveal button not found')
    }
    button.click()
    await new Promise((resolve) => setTimeout(resolve, 400))
    const scroller = frame.querySelector<HTMLElement>('[data-worktree-sidebar]')
    const activeRow = frame.querySelector<HTMLElement>(
      '[data-workspace-agent-row][data-focused-agent-pane="true"]'
    )
    if (!scroller || !activeRow) {
      const rows = Array.from(frame.querySelectorAll('[data-worktree-virtual-row-key]')).map((el) =>
        el.getAttribute('data-worktree-virtual-row-key')
      )
      const sessionRows = Array.from(frame.querySelectorAll('[data-workspace-agent-row]')).map(
        (el) =>
          `${el.textContent?.slice(0, 25)}|focused=${el.getAttribute('data-focused-agent-pane')}`
      )
      throw new Error(
        `Expected active project session row to be mounted after reveal. scroller=${Boolean(scroller)} scrollTop=${scroller?.scrollTop} rows=${JSON.stringify(rows)} sessionRows=${JSON.stringify(sessionRows)}`
      )
    }
    if (scroller.scrollTop <= 0) {
      throw new Error(`Expected scroller to scroll down, got scrollTop=${scroller.scrollTop}`)
    }
    if (activeRow.dataset.scrollRevealHighlight !== 'true') {
      throw new Error('Expected active project session row to have reveal highlight')
    }
    if (activeRow.tabIndex !== 0) {
      throw new Error(
        `Expected project session row to be keyboard focusable, got tabIndex=${activeRow.tabIndex}`
      )
    }
    const scrollerRect = scroller.getBoundingClientRect()
    const rowRect = activeRow.getBoundingClientRect()
    if (rowRect.top < scrollerRect.top || rowRect.bottom > scrollerRect.bottom + 1) {
      throw new Error(
        `Expected active row (${rowRect.top}..${rowRect.bottom}) inside scroller (${scrollerRect.top}..${scrollerRect.bottom})`
      )
    }
  }
})
