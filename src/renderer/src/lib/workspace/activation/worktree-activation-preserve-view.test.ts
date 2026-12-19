import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store/index'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import { activateAndRevealFolderWorkspaceWithOutcome } from './worktree-activation'

function seedFolderWorkspace(activeView: 'terminal' | 'bots', alreadyActive: boolean) {
  vi.useFakeTimers()
  vi.setSystemTime(100_000)
  const folderId = 'folder-1'
  const workspaceKey = folderWorkspaceKey(folderId)
  useAppStore.setState({
    activeRepoId: null,
    activeWorktreeId: alreadyActive ? workspaceKey : null,
    activeWorkspaceKey: alreadyActive ? workspaceKey : null,
    activeWorkspaceExecutionHostId: null,
    activeView,
    folderWorkspaces: [makeFolderWorkspace({ id: folderId, folderPath: '/tmp/folder-1' })],
    worktreesByRepo: {},
    lastVisitedAtByWorktreeId: alreadyActive ? { [workspaceKey]: 90_000 } : {},
    worktreeNavHistory: [],
    worktreeNavHistoryIndex: -1
  })
  return { folderId, workspaceKey }
}

describe('preserveActiveView activation', () => {
  const initialSnapshot = useAppStore.getState()

  afterEach(() => {
    vi.useRealTimers()
    useAppStore.setState(initialSnapshot, true)
  })

  it('keeps the current view and skips the nav-history entry', () => {
    const { folderId, workspaceKey } = seedFolderWorkspace('bots', false)
    const outcome = activateAndRevealFolderWorkspaceWithOutcome(folderId, {
      providesInitialSurface: true,
      revealInSidebar: false,
      preserveActiveView: true
    })
    expect('opened' in outcome).toBe(true)
    const state = useAppStore.getState()
    expect(state.activeView).toBe('bots')
    expect(state.activeWorktreeId).toBe(workspaceKey)
    expect(state.worktreeNavHistory).toHaveLength(0)
  })

  it('without the option still forces the terminal view and records history', () => {
    const { folderId, workspaceKey } = seedFolderWorkspace('bots', false)
    const outcome = activateAndRevealFolderWorkspaceWithOutcome(folderId, {
      providesInitialSurface: true,
      revealInSidebar: false
    })
    expect('opened' in outcome).toBe(true)
    const state = useAppStore.getState()
    expect(state.activeView).toBe('terminal')
    expect(state.worktreeNavHistory).toEqual([workspaceKey])
  })

  it('treats a same-workspace activation in the preserved view as a plain reselect', () => {
    const { folderId, workspaceKey } = seedFolderWorkspace('bots', true)
    vi.setSystemTime(200_000)
    const outcome = activateAndRevealFolderWorkspaceWithOutcome(folderId, {
      providesInitialSurface: true,
      revealInSidebar: false,
      preserveActiveView: true
    })
    expect('opened' in outcome).toBe(true)
    const state = useAppStore.getState()
    expect(state.activeView).toBe('bots')
    // Plain reselect: the old recency stamp is not refreshed.
    expect(state.lastVisitedAtByWorktreeId[workspaceKey]).toBe(90_000)
    expect(state.worktreeNavHistory).toHaveLength(0)
  })
})
