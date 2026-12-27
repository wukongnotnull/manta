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

function OpenActivity(): null {
  const [, setOpen] = useNativeChatActivityOpen()
  useEffect(() => setOpen(true), [setOpen])
  return null
}

function FixtureFrame({ width }: { width: number }): React.JSX.Element {
  return (
    <NativeChatViewTabContext
      value={{ tabId: TAB_ID, worktreeId: WORKTREE_ID, conversation: 'fixture-session' }}
    >
      <OpenActivity />
      <div
        className="native-chat-appearance flex overflow-hidden border border-chat-composer-border bg-chat-canvas"
        style={{ width, height: 520 }}
      >
        <NativeChatActivityFrame controller={controller} worktreeId={WORKTREE_ID}>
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
