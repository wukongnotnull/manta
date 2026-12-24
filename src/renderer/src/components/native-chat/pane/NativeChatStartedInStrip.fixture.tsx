import { defineFixture } from '../../../component-fixtures/component-fixture'
import { seedWorkspaces } from '../../sidebar/worktree-card-slot-fixture-seeds'
import { NativeChatStartedInStrip } from './NativeChatStartedInStrip'

export const inChat = defineFixture({
  width: 720,
  setup: () => {
    seedWorkspaces([{ id: 'wt-1', name: 'manta-desktop', agents: [] }], Date.now())
  },
  render: () => (
    <div className="bg-chat-canvas py-2">
      <NativeChatStartedInStrip ownerWorktreeId="wt-1" />
    </div>
  )
})

export const unresolved = defineFixture({
  width: 720,
  setup: () => {
    seedWorkspaces([{ id: 'wt-1', name: 'manta-desktop', agents: [] }], Date.now())
  },
  render: () => (
    <div className="bg-chat-canvas py-2">
      <NativeChatStartedInStrip ownerWorktreeId={null} />
      <div className="px-6 text-xs">next row</div>
    </div>
  )
})
