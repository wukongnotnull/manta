import { expect, it } from 'vitest'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { WorkspaceSessionState } from '../../../../shared/workspace-session/workspace-session-state-types'
import {
  placeUnshownLiveTerminals,
  type LiveTerminalPlacementPorts
} from './unshown-live-terminal-placement'

const WT = 'repo-1::/tmp/dock-worktree'
const LEAF = '11111111-1111-4111-8111-111111111111'

type PlacementPty =
  ReturnType<LiveTerminalPlacementPorts['ptys']> extends Iterable<infer Pty> ? Pty : never

function livePty(ptyId: string, embeddedBacking?: true): PlacementPty {
  return {
    ptyId,
    incarnationId: null,
    worktreeId: WT,
    connectionId: null,
    runtimeSessionOwned: false,
    connected: true,
    ...(embeddedBacking ? { embeddedBacking } : {})
  }
}

// A placed backing terminal becomes a second, visible tab beside the dock that already shows it.
it('places unshown live terminals in tabs, but never a chat dock backing terminal', async () => {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: placement reads only a session's pane bindings.
  const session = {
    tabsByWorktree: {},
    terminalLayoutsByTabId: {},
    embeddedBackingByWorktree: {
      [WT]: {
        terminalLayoutsByTabId: {
          'embedded-tab': {
            root: { type: 'leaf', leafId: LEAF },
            activeLeafId: LEAF,
            expandedLeafId: null,
            ptyIdsByLeafId: { [LEAF]: 'pty-saved-backing' }
          }
        }
      }
    }
  } as unknown as WorkspaceSessionState
  const adopted: string[] = []

  const placement = await placeUnshownLiveTerminals({
    refreshInventory: async () => ({ workspaceIds: new Set([WT]) }),
    ptys: () => [
      livePty('pty-live-backing', true),
      livePty('pty-saved-backing'),
      livePty('pty-unshown')
    ],
    isStillBinding: () => false,
    paneOf: () => ({ tabId: null, paneKey: null, recordedAtGraphSequence: 0 }),
    hostIds: () => [LOCAL_EXECUTION_HOST_ID],
    session: () => session,
    apply: async (command) => {
      adopted.push(command.adopt?.ptyId ?? '')
      return { ok: false, code: 'window_not_owned' }
    },
    recordPane: () => {}
  })

  expect(adopted).toEqual(['pty-unshown'])
  expect(placement.declined).toEqual(['pty-unshown'])
})
