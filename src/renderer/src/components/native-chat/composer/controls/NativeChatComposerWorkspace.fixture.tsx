import { defineFixture } from '../../../../component-fixtures/component-fixture'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'
import { nativeChatAppearanceStyle } from '../../appearance/native-chat-appearance-style'
import { useAppStore } from '@/store'

function workspaceFixture({
  branch = 'master',
  width = 640,
  hostId = 'local',
  folder = false,
  checkout = 'orca',
  isMainWorktree = true,
  openBranchPicker = false,
  openWorktreeMenu = false,
  openNewWorktreeSubmenu = false,
  folderName = 'notes',
  machineName = '',
  pending = false,
  fontSize
}: {
  branch?: string
  width?: number
  hostId?: 'local' | `runtime:${string}` | `ssh:${string}`
  folder?: boolean
  checkout?: string
  isMainWorktree?: boolean
  openBranchPicker?: boolean
  openWorktreeMenu?: boolean
  openNewWorktreeSubmenu?: boolean
  folderName?: string
  machineName?: string
  pending?: boolean
  fontSize?: number
} = {}) {
  const repo: Repo = {
    id: 'composer-preview',
    path: '/preview/orca',
    displayName: folder ? folderName : 'orca',
    badgeColor: '',
    addedAt: 1,
    kind: folder ? 'folder' : 'git',
    executionHostId: hostId
  }
  const workspace: Worktree = {
    id: `${repo.id}::${repo.path}`,
    repoId: repo.id,
    hostId,
    instanceId: 'composer-preview-instance',
    path: repo.path,
    displayName: folder ? folderName : checkout,
    branch: folder ? '' : branch,
    head: folder ? '' : 'a1b2c3d4e5f6',
    isBare: false,
    isMainWorktree,
    comment: '',
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 1
  }
  const siblingWorktree: Worktree = {
    ...workspace,
    id: `${repo.id}::/preview/orca-worktrees/skipjack`,
    path: '/preview/orca-worktrees/skipjack',
    displayName: 'skipjack',
    branch: 'skipjack',
    isMainWorktree: false
  }
  const extraWorktrees = openWorktreeMenu ? [workspace, siblingWorktree] : [workspace]
  return defineFixture({
    width,
    store: {
      repos: [repo],
      worktreesByRepo: { [repo.id]: extraWorktrees },
      unifiedTabsByWorktree: {
        [workspace.id]: [
          {
            id: 'composer-preview-tab',
            entityId: 'composer-preview-session',
            contentType: 'agent-session',
            agentSessionAgent: 'codex',
            worktreeId: workspace.id,
            groupId: 'preview',
            executionHostId: hostId,
            label: 'Chat',
            customLabel: null,
            color: null,
            sortOrder: 0,
            createdAt: 1
          }
        ]
      }
    },
    setup: () => {
      useAppStore.setState((state) => ({
        settings: { ...getDefaultSettings('/home/fixture'), ...state.settings, machineName }
      }))
    },
    render: () => (
      <div
        className="native-chat-appearance bg-background p-3"
        style={
          fontSize ? nativeChatAppearanceStyle({ nativeChatAppearance: { fontSize } }) : undefined
        }
      >
        <div className="rounded-2xl border border-chat-composer-border bg-muted/45 p-1">
          <NativeChatComposerWorkspace
            terminalTabId="composer-preview-tab"
            pending={pending}
            worktreeBridge={openWorktreeMenu ? { hasHistory: true } : undefined}
          />
        </div>
      </div>
    ),
    interact: async (frame) => {
      const header = frame.querySelector<HTMLElement>('[data-native-chat-workspace-header]')
      if (!header) {
        throw new Error('The workspace header bar must render')
      }
      const hostChip = header.querySelector<HTMLElement>('[data-native-chat-workspace-host]')
      if (!hostChip || hostChip.getBoundingClientRect().width === 0) {
        throw new Error('The host chip must be visible')
      }
      if (hostId === 'local' && machineName) {
        if (hostChip.getAttribute('data-machine-name') !== machineName) {
          throw new Error('Local host chip must expose machine name for its tooltip')
        }
        if (hostChip.hasAttribute('title')) {
          throw new Error('Local host chip must not set native title alongside Radix Tooltip')
        }
      }
      const projectChip = header.querySelector<HTMLElement>('[data-native-chat-workspace-project]')
      if (!projectChip || projectChip.getBoundingClientRect().width === 0) {
        throw new Error('The project chip must be visible')
      }
      if (projectChip.hasAttribute('title')) {
        throw new Error('Project chip must not set native title alongside Radix Tooltip')
      }
      if (pending) {
        const pendingWorktree = header.querySelector<HTMLElement>(
          '[data-native-chat-workspace-pending-worktree]'
        )
        if (!pendingWorktree) {
          throw new Error('Pending creation header must render read-only worktree chip')
        }
        return
      }
      if (folder) {
        const folderCheckout = header.querySelector<HTMLElement>(
          '[data-native-chat-workspace-folder-checkout]'
        )
        if (!folderCheckout) {
          throw new Error('Folder workspace must show read-only Local checkout chip')
        }
        if (header.querySelector('[aria-label^="Switch branch:"]')) {
          throw new Error('Folder workspace must hide the branch control')
        }
        return
      }
      const worktreeTrigger = header.querySelector<HTMLButtonElement>(
        '[data-native-chat-worktree-menu-trigger]'
      )
      if (!worktreeTrigger) {
        throw new Error('Git workspace must render the interactive worktree menu trigger')
      }
      if (!isMainWorktree && worktreeTrigger.textContent?.trim() !== checkout) {
        throw new Error(
          `Worktree menu trigger must display worktree name "${checkout}", got "${worktreeTrigger.textContent?.trim() ?? ''}"`
        )
      }
      if (openWorktreeMenu) {
        worktreeTrigger.click()
        await new Promise((resolve) => setTimeout(resolve, 60))
        const listbox = document.querySelector<HTMLElement>('[role="listbox"]')
        if (!listbox) {
          throw new Error('The header worktree popover must open')
        }
        const options = Array.from(
          document.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)')
        )
        if (options.length < 3) {
          throw new Error(`Expected at least 3 enabled worktree options, got ${options.length}`)
        }
        options[0]!.focus()
        options[0]!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
        )
        if (document.activeElement !== options[1]) {
          throw new Error('ArrowDown must move focus to the next option')
        }
        options[1]!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
        )
        if (document.activeElement !== options[2]) {
          throw new Error('ArrowDown must continue across sections into existing worktrees')
        }
        options[2]!.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
        )
        if (document.activeElement !== options[0]) {
          throw new Error('Home must move focus back to the first option')
        }
        if (openNewWorktreeSubmenu) {
          const newWorktreeOption = document.querySelector<HTMLButtonElement>(
            '[data-new-session-new-worktree-option]'
          )
          if (!newWorktreeOption) {
            throw new Error('The New worktree row must expose the base-branch submenu option')
          }
          newWorktreeOption.focus()
          newWorktreeOption.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
          )
          await new Promise((resolve) => setTimeout(resolve, 60))
          const submenu = document.querySelector<HTMLElement>('[aria-label="Base branch"]')
          if (!submenu) {
            throw new Error('ArrowRight on New worktree must open the base-branch submenu')
          }
        }
        return
      }
      const branchButton =
        header.querySelector<HTMLButtonElement>('[aria-label^="Switch branch:"]') ??
        Array.from(header.querySelectorAll<HTMLButtonElement>('button')).at(-1)
      if (!branchButton) {
        throw new Error('The branch control must be present')
      }
      const expectedAction = !branch
        ? 'Copy Commit a1b2c3d (not a branch)'
        : hostId.startsWith('ssh:')
          ? `Copy ${branch}`
          : `Switch branch: ${branch}`
      if (branchButton.getAttribute('aria-label') !== expectedAction) {
        throw new Error('The identity control must retain its switch or copy action')
      }
      if (openBranchPicker) {
        branchButton.click()
        let copyBranchButton: HTMLButtonElement | null = null
        for (let attempt = 0; attempt < 20; attempt += 1) {
          copyBranchButton = document.querySelector<HTMLButtonElement>(
            'button[aria-label="Copy branch name"]'
          )
          if (copyBranchButton) {
            break
          }
          await new Promise((resolve) => setTimeout(resolve, 25))
        }
        if (!copyBranchButton) {
          throw new Error(
            'The branch picker must still offer Copy branch name when localBranches has not loaded'
          )
        }
      }
    }
  })
}

export const shortBranch = workspaceFixture()
export const branchNamedWorktree = workspaceFixture({
  branch: 'worktree-branch-name',
  checkout: 'worktree-branch-name',
  isMainWorktree: false
})
export const branchNamedMainCheckout = workspaceFixture({
  branch: 'main',
  checkout: 'main',
  isMainWorktree: true
})
export const branchNamedWorktreePicker = workspaceFixture({
  branch: 'worktree-branch-name',
  checkout: 'worktree-branch-name',
  isMainWorktree: false,
  openBranchPicker: true
})
export const longBranch = workspaceFixture({
  branch: 'feature/keep-the-composer-branch-button-within-a-narrow-pane'
})
export const narrowBranch = workspaceFixture({
  branch: 'feature/keep-the-composer-branch-button-within-a-narrow-pane',
  width: 260
})
export const constrainedLongBranch = workspaceFixture({
  branch:
    'feature/keep-the-composer-branch-button-within-a-narrow-pane-and-preserve-the-workspace-label',
  width: 440
})
export const largeTextContext = workspaceFixture({
  width: 584,
  fontSize: 20,
  checkout: 'workspace-with-a-long-checkout-name',
  isMainWorktree: false,
  machineName: 'Brennans-development-machine-with-a-long-name'
})
export const remoteBranch = workspaceFixture({ hostId: 'runtime:preview-server' })
export const sshBranch = workspaceFixture({ hostId: 'ssh:preview-server' })
export const detachedCommit = workspaceFixture({ branch: '' })
export const folderWorkspace = workspaceFixture({ folder: true, width: 320 })
export const narrowLongFolder = workspaceFixture({
  folder: true,
  width: 260,
  folderName: 'quarterly-planning-notes-and-research-for-the-design-team'
})
export const pendingWorktree = workspaceFixture({ pending: true, branch: 'main' })
export const worktreeMenuOpen = workspaceFixture({
  branch: 'main',
  checkout: 'orca',
  isMainWorktree: true,
  openWorktreeMenu: true
})
export const worktreeMenuSubmenuOpen = workspaceFixture({
  branch: 'main',
  checkout: 'orca',
  isMainWorktree: true,
  openWorktreeMenu: true,
  openNewWorktreeSubmenu: true
})
