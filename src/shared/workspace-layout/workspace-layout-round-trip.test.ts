import { describe, expect, it } from 'vitest'
import { LOCAL_EXECUTION_HOST_ID, type ExecutionHostId } from '../execution-host/execution-host'
import type { WorkspaceSessionState } from '../workspace-session/workspace-session-state-types'
import { loadWorkspaceLayout } from './persistence/workspace-layout-load'
import { checkWorkspaceLayoutModelRules } from './invariants/workspace-layout-model-rules'
import { checkWorkspaceLayoutRules } from './invariants/workspace-layout-rules'
import { saveWorkspaceLayout } from './persistence/workspace-layout-save'
import { checkLayoutRoundTrip } from './persistence/workspace-layout-round-trip-check'
import { editorFileKey } from './editor-tabs/workspace-layout-editor-tab-file'
import {
  localDesktopSession,
  WORKSPACE_LAYOUT_PROFILES
} from './persistence/workspace-layout-profile.test-fixture'
import { emptySession, leaf } from './persistence/workspace-layout-session.test-fixture'

/** What reaches disk: the profile documents are JSON, so an undefined field is a missing one. */
const onDisk = (session: WorkspaceSessionState): unknown => JSON.parse(JSON.stringify(session))

function mintLeafIds(): () => string {
  let next = 0
  return () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`
}

function mintIds(): () => string {
  let next = 0
  return () => `minted-${++next}`
}

function roundTrip(hostId: ExecutionHostId, session: WorkspaceSessionState) {
  const loaded = loadWorkspaceLayout(hostId, session, {
    mintId: mintIds(),
    mintLeafId: mintLeafIds()
  })
  return { loaded, saved: saveWorkspaceLayout(loaded) }
}

const PROFILES = WORKSPACE_LAYOUT_PROFILES.map(
  (profile) => [profile.name, profile.hostId, profile.build] as const
)

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) {
      deepFreeze(child)
    }
  }
  return value
}

describe('workspace layout Loader and Serializer', () => {
  it.each(PROFILES)(
    '%s: save(load(stored)) writes exactly what was stored',
    (_name, hostId, build) => {
      const stored = deepFreeze(build())
      const before = structuredClone(stored)
      const { loaded, saved } = roundTrip(hostId, stored)
      expect(loaded.changes).toEqual([])
      expect(onDisk(saved)).toEqual(onDisk(stored))
      // The Loader never edits the Store's object (enforced by deepFreeze as well).
      expect(stored).toEqual(before)
    }
  )

  it.each(PROFILES)('%s: a second round trip changes nothing', (_name, hostId, build) => {
    const once = roundTrip(hostId, build()).saved
    const twice = roundTrip(hostId, once)
    expect(twice.loaded.changes).toEqual([])
    expect(onDisk(twice.saved)).toEqual(onDisk(once))
  })

  it.each(PROFILES)(
    '%s: the model obeys the structural rules the stored partition obeys',
    (_name, hostId, build) => {
      const stored = build()
      const { loaded } = roundTrip(hostId, stored)
      expect(checkWorkspaceLayoutRules([{ hostId, session: stored }])).toEqual([])
      expect(checkWorkspaceLayoutModelRules([loaded.layout])).toEqual([])
    }
  )

  it('round-trips untitled note flags', () => {
    const stored = localDesktopSession()
    const [file] = stored.openFilesByWorktree?.['repo-1::/Users/dev/orca'] ?? []
    Object.assign(file!, { isUntitled: true, deleteUntouchedOnClose: false })
    const { loaded, saved } = roundTrip(LOCAL_EXECUTION_HOST_ID, stored)
    expect(loaded.changes).toEqual([])
    expect(loaded.layout.workspaces['repo-1::/Users/dev/orca']?.editorFiles?.[0]).toMatchObject({
      isUntitled: true,
      deleteUntouchedOnClose: false
    })
    expect(saved.openFilesByWorktree?.['repo-1::/Users/dev/orca']?.[0]).toMatchObject({
      isUntitled: true,
      deleteUntouchedOnClose: false
    })
    expect(checkLayoutRoundTrip(LOCAL_EXECUTION_HOST_ID, stored).findings).toEqual([])

    const legacy = localDesktopSession()
    const legacyRoundTrip = roundTrip(LOCAL_EXECUTION_HOST_ID, legacy)
    expect(legacyRoundTrip.loaded.changes).toEqual([])
    expect(
      legacyRoundTrip.saved.openFilesByWorktree?.['repo-1::/Users/dev/orca']?.[0]
    ).not.toHaveProperty('isUntitled')
    expect(
      legacyRoundTrip.saved.openFilesByWorktree?.['repo-1::/Users/dev/orca']?.[0]
    ).not.toHaveProperty('deleteUntouchedOnClose')
  })

  it('round-trips chat dock layouts as desktop view state', () => {
    const stored = localDesktopSession()
    const dockLayout = {
      version: 1 as const,
      zones: {
        side: {
          tabs: [{ id: 'background-tasks', kind: 'background-tasks' as const }],
          activeTabId: 'background-tasks'
        }
      },
      sizes: { side: 0.66 },
      expandedZone: null,
      visible: true,
      launcherSummoned: false
    }
    stored.chatDockLayoutBySessionId = { 'local:agent-session-1': dockLayout }

    const { loaded, saved } = roundTrip(LOCAL_EXECUTION_HOST_ID, stored)

    expect(loaded.changes).toEqual([])
    expect(loaded.desktopView.chatDockLayoutBySessionId).toEqual({
      'local:agent-session-1': dockLayout
    })
    expect(saved.chatDockLayoutBySessionId).toEqual({ 'local:agent-session-1': dockLayout })
    expect(checkLayoutRoundTrip(LOCAL_EXECUTION_HOST_ID, stored).findings).toEqual([])
  })

  it('round-trips embedded backing as carried records without visible promotion', () => {
    const worktreeId = 'repo-1::/Users/dev/orca'
    const terminalId = 'embedded-terminal-1'
    const browserId = 'embedded-browser-1'
    const terminalLeaf = leaf(9)
    const backing = {
      terminalTabs: [
        {
          id: terminalId,
          ptyId: null,
          worktreeId,
          title: 'Embedded terminal',
          customTitle: null,
          color: null,
          sortOrder: 0,
          createdAt: 1_700_000_000_000,
          embeddedIn: 'native-chat-side-panel' as const,
          embeddedOwnerSessionKey: 'local:session-1'
        }
      ],
      terminalLayoutsByTabId: {
        [terminalId]: {
          root: { type: 'leaf' as const, leafId: terminalLeaf },
          activeLeafId: terminalLeaf,
          expandedLeafId: null,
          ptyIdsByLeafId: { [terminalLeaf]: 'pty-embedded' },
          buffersByLeafId: { [terminalLeaf]: 'embedded output' }
        }
      },
      localOnlyScrollbackByTabId: {
        [terminalId]: { [terminalLeaf]: 'local embedded output' }
      },
      browserTabs: [
        {
          id: browserId,
          worktreeId,
          activePageId: 'embedded-page-1',
          pageIds: ['embedded-page-1'],
          url: 'https://example.com',
          title: 'Example',
          loading: false,
          faviconUrl: null,
          canGoBack: false,
          canGoForward: false,
          loadError: null,
          createdAt: 1_700_000_000_000,
          embeddedIn: 'native-chat-side-panel' as const,
          embeddedOwnerSessionKey: 'local:session-1'
        }
      ]
    }
    const stored = emptySession()
    stored.embeddedBackingByWorktree = { [worktreeId]: backing }
    stored.browserPagesByWorkspace = {
      [browserId]: [
        {
          id: 'embedded-page-1',
          workspaceId: browserId,
          worktreeId,
          url: 'https://example.com',
          title: 'Example',
          loading: false,
          faviconUrl: null,
          canGoBack: false,
          canGoForward: false,
          loadError: null,
          createdAt: 1_700_000_000_000
        }
      ]
    }

    const { loaded, saved } = roundTrip(LOCAL_EXECUTION_HOST_ID, stored)

    expect(loaded.changes).toEqual([])
    expect(loaded.layout.workspaces[worktreeId]).toBeUndefined()
    expect(saved.tabsByWorktree[worktreeId] ?? []).toEqual([])
    expect(saved.browserTabsByWorktree?.[worktreeId] ?? []).toEqual([])
    expect(saved.embeddedBackingByWorktree).toEqual({ [worktreeId]: backing })
    expect(onDisk(saved)).toEqual(onDisk(stored))
  })

  it('keeps one record per tab and per-view state out of the model', () => {
    const { loaded } = roundTrip(LOCAL_EXECUTION_HOST_ID, localDesktopSession())
    const layoutJson = JSON.stringify(loaded.layout)
    for (const perView of [
      'activeTabId',
      'recentTabIds',
      'activeLeafId',
      'expandedLeafId',
      'lastFocusedAt',
      'dirtyDraftContent',
      'sortOrder'
    ]) {
      expect(layoutJson).not.toContain(`"${perView}"`)
    }
    const workspace = loaded.layout.workspaces['repo-1::/Users/dev/orca']!
    expect(workspace.tabs.map((tab) => [tab.id, tab.kind])).toEqual([
      ['tab-shell', 'terminal'],
      ['tab-agent', 'terminal'],
      ['editor:src/app.ts', 'editor'],
      ['browser-1', 'browser'],
      ['agent-session-1', 'agent-session'],
      ['tab-unbound', 'terminal']
    ])
    // tab-agent's terminal id is term-agent: its pane's data is keyed by leaf alone, and the
    // round trip above saved its pane records under the terminal id.
    expect(workspace.leaves?.[leaf(3)]).toMatchObject({
      incarnationId: 'inc-3',
      // The fixture's record is a quit capture: a running agent's resume record, not a sleep.
      resume: { agent: 'claude' }
    })
    expect(workspace.groups.map((group) => group.tabOrder)).toEqual([
      ['tab-shell', 'tab-agent', 'editor:src/app.ts'],
      ['browser-1', 'agent-session-1', 'tab-unbound']
    ])
    expect(loaded.desktopView.groups['repo-1::/Users/dev/orca']!['group-a']).toEqual({
      activeTabId: 'tab-agent',
      recentTabIds: ['tab-shell', 'tab-agent']
    })
    // Keyed as editorFileKey keys it: a layout-owner build keys by owned file id.
    expect(loaded.desktopView.editorDrafts['repo-1::/Users/dev/orca']).toEqual({
      [editorFileKey({ filePath: '/Users/dev/orca/src/app.ts' })]: {
        dirtyDraftContent: 'export {}\n',
        lastKnownDiskSignature: 'sig-1'
      }
    })
  })
})
