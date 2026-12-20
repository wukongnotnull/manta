import { defineFixture } from '../../component-fixtures/component-fixture'
import { setRendererUiLanguage } from '@/i18n/i18n'
import type { ExecutionHostRegistryEntry } from '../../../../shared/execution-host/execution-host-registry-entry'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import { NewSessionSelectorBar } from './NewSessionSelectorBar'
import type {
  NewSessionHostOption,
  NewSessionProjectOption,
  NewSessionWorktreeMode
} from './new-session-selector-model'

const localEntry: ExecutionHostRegistryEntry = {
  id: 'local',
  kind: 'local',
  label: 'This computer',
  detail: '',
  health: 'local'
}

const remoteEntry: ExecutionHostRegistryEntry = {
  id: 'runtime:dev-box',
  kind: 'runtime',
  label: 'Dev Server',
  detail: 'Remote',
  health: 'disconnected'
}

const hosts: NewSessionHostOption[] = [
  {
    hostId: 'local',
    entry: localEntry,
    isLocal: true,
    isConnected: true,
    isConnecting: false,
    connectAction: null
  },
  {
    hostId: 'runtime:dev-box',
    entry: remoteEntry,
    isLocal: false,
    isConnected: false,
    isConnecting: false,
    connectAction: { kind: 'runtime', environmentId: 'dev-box' }
  }
]

const gitRepo: Repo = {
  id: 'repo-manta',
  path: '/Users/dev/manta',
  displayName: 'manta',
  badgeColor: '#000',
  addedAt: 1,
  kind: 'git',
  worktreeBaseRef: 'main'
}

const folderRepo: Repo = {
  id: 'repo-cli',
  path: '/Users/dev/cli-project',
  displayName: 'CLI Project',
  badgeColor: '#000',
  addedAt: 2,
  kind: 'folder'
}

const projects: NewSessionProjectOption[] = [
  {
    key: 'repo:repo-manta',
    selection: { kind: 'repo', repoId: 'repo-manta' },
    hostId: 'local',
    displayName: 'manta',
    path: '/Users/dev/manta',
    isGit: true,
    repo: gitRepo
  },
  {
    key: 'repo:repo-cli',
    selection: { kind: 'repo', repoId: 'repo-cli' },
    hostId: 'local',
    displayName: 'CLI Project',
    path: '/Users/dev/cli-project',
    isGit: false,
    repo: folderRepo
  }
]

const mainWorktree: Worktree = {
  id: 'wt-main',
  repoId: 'repo-manta',
  path: '/Users/dev/manta',
  head: '1234567',
  branch: 'refs/heads/main',
  isBare: false,
  isMainWorktree: true,
  displayName: 'main',
  comment: '',
  linkedIssue: null,
  linkedPR: null,
  linkedLinearIssue: null,
  isArchived: false,
  isUnread: false,
  isPinned: false,
  sortOrder: 0,
  lastActivityAt: 0
}

function noop(): void {}

function makeScene(args: {
  width: number
  projectIndex: number
  worktreeMode: NewSessionWorktreeMode
  baseBranch?: string | null
  repoHasNoCommits?: boolean
  openTrigger?: 'project' | 'worktree' | 'host'
}) {
  const selected = projects[args.projectIndex] ?? projects[0]!
  return defineFixture({
    width: args.width,
    render: () => (
      <div
        data-native-chat-root="true"
        className="native-chat-appearance flex min-h-88 w-full flex-col justify-end bg-chat-pane p-4"
      >
        <div
          data-native-chat-composer-shell=""
          className="rounded-2xl border border-chat-composer-border bg-muted/45 p-1.5"
        >
          <NewSessionSelectorBar
            hosts={hosts}
            selectedHostId="local"
            projects={projects}
            selectedProjectOption={selected}
            selectedProject={selected.selection}
            worktrees={[mainWorktree]}
            repoHasNoCommits={args.repoHasNoCommits}
            targetWorktree={selected.isGit ? mainWorktree : null}
            worktreeMode={args.worktreeMode}
            baseBranch={args.baseBranch ?? null}
            onSelectHost={noop}
            onConnectHost={noop}
            onAddRemoteHost={noop}
            onSelectProject={noop}
            onAddProjectAction={noop}
            onSelectWorktreeMode={noop}
            onSelectBaseBranch={noop}
          />
          <div className="rounded-xl border border-chat-composer-border bg-chat-composer-surface p-3">
            <div className="min-h-10 text-sm text-chat-foreground-faint">
              提问任何问题，使用 @ 提及，/ 执行操作
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>+ Claude Sonnet</span>
              <span>发送</span>
            </div>
          </div>
        </div>
      </div>
    ),
    interact: async (frame) => {
      await setRendererUiLanguage('zh')
      if (args.openTrigger === 'project') {
        frame.querySelector<HTMLButtonElement>('[data-new-session-project-trigger]')?.click()
      } else if (args.openTrigger === 'worktree') {
        frame.querySelector<HTMLButtonElement>('[data-new-session-worktree-trigger]')?.click()
      } else if (args.openTrigger === 'host') {
        frame.querySelector<HTMLButtonElement>('[data-new-session-host-trigger]')?.click()
      }
    }
  })
}

export const gitLocal720 = makeScene({
  width: 720,
  projectIndex: 0,
  worktreeMode: { kind: 'local-checkout' }
})

export const gitNewWorktree720 = makeScene({
  width: 720,
  projectIndex: 0,
  worktreeMode: { kind: 'new-worktree' },
  baseBranch: 'main'
})

export const nonGitWorktreePopover720 = makeScene({
  width: 720,
  projectIndex: 1,
  worktreeMode: { kind: 'local-checkout' },
  openTrigger: 'worktree'
})

export const emptyGitWorktreePopover720 = makeScene({
  width: 720,
  projectIndex: 0,
  worktreeMode: { kind: 'local-checkout' },
  repoHasNoCommits: true,
  openTrigger: 'worktree'
})

export const projectPopover720 = makeScene({
  width: 720,
  projectIndex: 1,
  worktreeMode: { kind: 'local-checkout' },
  openTrigger: 'project'
})

export const narrow320 = makeScene({
  width: 320,
  projectIndex: 0,
  worktreeMode: { kind: 'new-worktree' },
  baseBranch: 'feat/new-session-selector-bar'
})
