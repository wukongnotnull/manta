import { useEffect } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import type { Repo } from '../../../../../shared/repository/repo-types'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { makeUnifiedTab } from '@/store/slices/tabs/tab-group.test-fixture'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import {
  NativeChatActivityFrame,
  type NativeChatActivityController
} from './NativeChatActivityFrame'
import { useNativeChatActivityOpen } from './native-chat-activity-open'

const REPO: Repo = {
  id: 'repo-activity',
  path: '/workspace/project-optimization-handle',
  displayName: 'project-optimization-handle',
  badgeColor: '#737373',
  addedAt: 0
}
const WORKTREE_ID = 'repo-activity::/workspace/project-optimization-handle'
const TAB_ID = 'activity-frame-fixture-tab'
const GROUP_ID = 'activity-frame-fixture-group'
const worktree = makeWorktree({
  id: WORKTREE_ID,
  repoId: REPO.id,
  path: '/workspace/project-optimization-handle',
  displayName: 'project_optimization_handle',
  branch: 'refs/heads/activity-panel'
})
const tab = makeUnifiedTab({
  id: TAB_ID,
  worktreeId: WORKTREE_ID,
  groupId: GROUP_ID,
  contentType: 'agent-session',
  entityId: 'fixture-session',
  label: 'Claude Chat'
})
const controller: NativeChatActivityController = {
  messages: [],
  journalItems: [],
  submissions: [],
  latestTurn: null
}

const outputPath = (name: string): string =>
  `/workspace/project-optimization-handle/src/components/native-chat/activity/${name}`
const outputEdit = (name: string) => ({
  type: 'tool-call' as const,
  name: 'Edit',
  input: {
    file_path: outputPath(name),
    old_string: 'before',
    new_string: 'after'
  },
  state: 'completed' as const
})
const outputsController: NativeChatActivityController = {
  messages: [
    {
      id: 'fixture-output-user',
      role: 'user',
      blocks: [{ type: 'text', text: 'Update the activity panel files' }],
      timestamp: 0,
      source: 'transcript'
    },
    {
      id: 'fixture-output-assistant',
      role: 'assistant',
      blocks: [
        outputEdit('NativeChatActivityPanelWithAnExceptionallyLongComponentName.tsx'),
        outputEdit('NativeChatActivitySection.tsx'),
        outputEdit('NativeChatActivityOutputFileRow.tsx'),
        outputEdit('NativeChatActivityEnvironmentSection.tsx'),
        outputEdit('NativeChatActivityChangesSection.tsx'),
        outputEdit('activity-panel-copy.md')
      ],
      timestamp: 1,
      source: 'transcript'
    }
  ],
  journalItems: [],
  submissions: [],
  latestTurn: null
}

function OpenActivity(): null {
  const [, setOpen] = useNativeChatActivityOpen()
  useEffect(() => setOpen(true), [setOpen])
  return null
}

function FixtureFrame({
  width,
  controller: frameController = controller
}: {
  width: number
  controller?: NativeChatActivityController
}): React.JSX.Element {
  return (
    <NativeChatViewTabContext
      value={{ tabId: TAB_ID, worktreeId: WORKTREE_ID, conversation: 'fixture-session' }}
    >
      <OpenActivity />
      <div
        className="native-chat-appearance flex overflow-hidden border border-chat-composer-border bg-chat-canvas"
        style={{ width, height: 520 }}
      >
        <NativeChatActivityFrame controller={frameController} worktreeId={WORKTREE_ID}>
          <div className="flex h-full min-w-0 flex-1 flex-col">
            <div className="flex h-[var(--orca-pane-title-height)] shrink-0 items-center justify-between border-b border-chat-composer-border px-3">
              <span className="text-sm font-medium text-chat-foreground-strong">Claude Chat</span>
              <span className="text-xs text-chat-hint">Activity panel</span>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-2 px-8 text-sm text-chat-foreground-strong">
              <p className="m-0">
                Conversation content stays full width behind the floating panel.
              </p>
              <p className="m-0 text-chat-hint">
                Resize below 760px and the activity column no longer squeezes the chat.
              </p>
            </div>
          </div>
        </NativeChatActivityFrame>
      </div>
    </NativeChatViewTabContext>
  )
}

const store = {
  repos: [REPO],
  worktreesByRepo: { [REPO.id]: [worktree] },
  unifiedTabsByWorktree: { [WORKTREE_ID]: [tab] },
  gitStatusByWorktree: { [WORKTREE_ID]: [] }
}

const storeWithChanges = {
  ...store,
  gitStatusByWorktree: {
    [WORKTREE_ID]: [
      {
        path: 'src/App.tsx',
        status: 'modified' as const,
        area: 'unstaged' as const,
        added: 12,
        removed: 3
      },
      {
        path: 'docs/activity-panel.md',
        status: 'added' as const,
        area: 'untracked' as const,
        added: 18,
        removed: 0
      }
    ]
  },
  gitBranchLineTotalByWorktree: {
    [WORKTREE_ID]: { added: 30, removed: 3, mergeBase: 'fixture-merge-base' }
  }
}

export const inlineWide = defineFixture({
  width: 980,
  store,
  render: () => <FixtureFrame width={900} />
})

export const floatingNarrow = defineFixture({
  width: 650,
  store,
  render: () => <FixtureFrame width={590} />
})

export const changesWide = defineFixture({
  width: 980,
  store: storeWithChanges,
  render: () => <FixtureFrame width={900} />
})

export const reorderedByKeyboard = defineFixture({
  width: 980,
  store,
  render: () => <FixtureFrame width={900} />,
  interact: async (frame) => {
    const handle = frame.querySelector<HTMLElement>('[aria-label="Reorder Outputs"]')
    handle?.focus()
    handle?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  }
})

export const outputsWide = defineFixture({
  width: 980,
  store,
  render: () => <FixtureFrame width={900} controller={outputsController} />
})

export const collapsedEnvironment = defineFixture({
  width: 980,
  store,
  render: () => <FixtureFrame width={900} />,
  interact: async (frame) => {
    frame.querySelector<HTMLElement>('button[aria-label="Environment"]')?.click()
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
})
