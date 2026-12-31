import { defineFixture } from '../../../../component-fixtures/component-fixture'
import type { AgentChildWorkView } from '../../../../../../shared/agent-status/child-work/agent-status-child-work-view'
import { NativeChatSidePanelBackgroundTasks } from './NativeChatSidePanelBackgroundTasks'

const minutes = (count: number) => Date.now() - count * 60_000

function child(
  id: string,
  kind: AgentChildWorkView['kind'],
  description: string,
  startedMinutesAgo: number,
  extra: Partial<AgentChildWorkView> = {}
): AgentChildWorkView {
  return {
    id,
    providerId: id,
    kind,
    description,
    state: 'working',
    membership: 'live',
    firstObservedAt: minutes(startedMinutesAgo),
    observedAt: minutes(0),
    stoppable: true,
    invocation: { invocationId: `${id}-run`, generation: 1 },
    ...extra
  }
}

const INVENTORY = {
  state: 'monitoring' as const,
  children: [
    child('fixture-agent-1', 'agent', 'Review the sample workspace', 6, {
      agentType: 'explore',
      operation: {
        toolName: 'Read',
        input: 'src/example.ts',
        basis: 'reported',
        observedAt: minutes(0)
      }
    }),
    child('fixture-command-1', 'command', 'pnpm dev --fixture', 4),
    child('fixture-command-2', 'command', 'pnpm test src/example.test.ts', 12, {
      state: 'done',
      membership: 'settled',
      outcome: 'succeeded',
      settledAt: minutes(3),
      stoppable: false
    }),
    child('fixture-agent-2', 'agent', 'Check the sample API', 9, {
      state: 'done',
      membership: 'settled',
      outcome: 'failed',
      settledAt: minutes(2),
      lastMessage: 'The sample endpoint did not answer. Check the server log before trying again.',
      stoppable: false
    })
  ]
}

export const tasks = defineFixture({
  width: 360,
  render: () => (
    <div className="flex h-[420px] flex-col bg-chat-canvas">
      <NativeChatSidePanelBackgroundTasks
        worktreeId={null}
        paneKey={null}
        inventory={INVENTORY}
        visible
      />
    </div>
  )
})

export const expanded = defineFixture({
  ...tasks,
  width: 280,
  interact: (frame) => {
    frame.querySelector<HTMLButtonElement>('[data-task-state="failed"]')?.click()
  }
})

export const empty = defineFixture({
  width: 360,
  render: () => (
    <div className="flex h-[240px] flex-col bg-chat-canvas">
      <NativeChatSidePanelBackgroundTasks
        worktreeId={null}
        paneKey={null}
        inventory={null}
        visible
      />
    </div>
  )
})
