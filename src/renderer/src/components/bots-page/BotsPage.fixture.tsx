import { defineFixture } from '../../component-fixtures/component-fixture'
import { stubBots } from '../../component-fixtures/fixture-bots'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import type { Bot } from '../../../../shared/bot-types'
import { mascotAvatar, type BotMascotId } from '../../../../shared/bot-avatar'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { ConfirmationDialogProvider } from '../dismiss/confirmation/confirmation-dialog'
import BotsPage from './BotsPage'

function bot(id: string, name: string, mascot: BotMascotId, sidebarOrder: number): Bot {
  return {
    id,
    name,
    hostId: 'local',
    folder: id,
    folderWorkspaceId: `fw-${id}`,
    agent: 'claude',
    avatar: mascotAvatar(mascot),
    paused: false,
    notifications: { needsPermission: true, taskComplete: true, couldNotFinish: true },
    members: [],
    slack: null,
    linear: null,
    github: null,
    chatSessionId: `chat-${id}`,
    sidebarOrder,
    createdAt: 1,
    updatedAt: 1
  }
}

const BOTS = [
  bot('disk', 'Disk Space', 'D1', 0),
  bot('triage', 'Triage bot', 'K2', 1),
  bot('release', 'Release manager', 'H1', 2)
]

function seededFolderWorkspaces(bots: readonly Bot[]): ReturnType<typeof makeFolderWorkspace>[] {
  return bots.map((owner) =>
    makeFolderWorkspace({
      id: owner.folderWorkspaceId,
      projectGroupId: 'bots',
      name: owner.name,
      folderPath: `/home/me/.orca/bots/${owner.folder}`
    })
  )
}

function seededStore(bots: readonly Bot[]): Record<string, unknown> {
  return {
    folderWorkspaces: seededFolderWorkspaces(bots)
  }
}

/** The catalog answer is async in the fixture environment: wait until the rows it drives exist. */
async function settleRows(el: HTMLElement): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if ((el.querySelector('[data-bots-page-master]')?.textContent ?? '').length > 20) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

function frame(width: number): React.JSX.Element {
  return (
    <ConfirmationDialogProvider>
      <div style={{ width, height: 560 }} className="flex min-h-0 flex-col">
        <BotsPage />
      </div>
    </ConfirmationDialogProvider>
  )
}

/** Bots listed, nothing selected yet: the detail half asks for a selection. */
export const empty = defineFixture({
  width: 1100,
  store: seededStore(BOTS),
  setup: () => stubBots(BOTS),
  render: () => frame(1100),
  interact: settleRows
})

/** Under 720px the page is one column: the list first, a selection would take the detail over. */
export const narrowList = defineFixture({
  width: 500,
  store: seededStore(BOTS),
  setup: () => stubBots(BOTS),
  render: () => frame(500),
  interact: settleRows
})

export const noBots = defineFixture({
  width: 1100,
  store: {},
  setup: () => stubBots([]),
  render: () => frame(1100)
})

/** The active workspace is a project, not a bot home: nothing of it leaks into the detail. */
export const activeProjectElsewhere = defineFixture({
  width: 1100,
  store: {
    ...seededStore(BOTS),
    activeWorkspaceKey: folderWorkspaceKey('fw-unrelated'),
    folderWorkspaces: [
      ...seededFolderWorkspaces(BOTS),
      makeFolderWorkspace({
        id: 'fw-unrelated',
        projectGroupId: 'p1',
        name: 'A project',
        folderPath: '/home/me/project'
      })
    ]
  },
  setup: () => stubBots(BOTS),
  render: () => frame(1100),
  interact: settleRows
})
