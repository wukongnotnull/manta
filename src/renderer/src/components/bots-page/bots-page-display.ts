import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useBots } from '@/lib/bot-catalog'
import { readHostBots } from '@/lib/bot-catalog-snapshot'
import { readBotGroups } from '@/lib/bot-group-catalog-snapshot'
import { findBotByWorkspace, useBotGroupForWorkspace } from '@/components/bots/bot-workspace'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectActiveWorkspaceTab } from '@/store/slices/tabs/active-tab-selection'
import type { BotsPageDetailState } from './use-bots-page-controller'
import type { BotsPageLocation } from '@/store/slices/ui/bots-page-location'

export type BotsPageDisplay =
  | { kind: 'empty' }
  | { kind: 'opening'; name: string | null }
  | { kind: 'failed'; name: string | null }
  | { kind: 'owned'; name: string | null; windowKey: string | null; scope: 'workspace' | 'tab' }
  | { kind: 'non-chat'; bot: Bot | null; group: BotGroup | null }
  | { kind: 'chat'; tab: Tab; bot: Bot | null; group: BotGroup | null }

const activeWorkspaceTabFields = [
  'activeWorkspaceKey',
  'activeWorktreeId',
  'activeGroupIdByWorktree',
  'groupsByWorktree',
  'unifiedTabsByWorktree'
] as const

const workspaceKeyFields = ['activeWorkspaceKey', 'activeWorktreeId'] as const

function projectable(tab: Tab | null): tab is Tab {
  return Boolean(
    tab &&
    ((tab.contentType === 'agent-session' && tab.agentSessionAgent) || tab.contentType === 'room')
  )
}

function nameOfLocation(location: BotsPageLocation): string | null {
  if (location.kind === 'group-room') {
    const group = readBotGroups().find(
      (entry) => entry.hostId === location.hostId && entry.id === location.groupId
    )
    return group?.name ?? null
  }
  const bot = readHostBots(location.hostId).find((entry) => entry.id === location.botId)
  return bot?.name ?? null
}

/** What the detail half shows: the transient open states the controller owns, else whatever the
 *  backing workspace's front tab projects — gated on that workspace being a bot's or group's home,
 *  so an unrelated active project never leaks into the page. */
export function useBotsPageDisplay(detail: BotsPageDetailState): BotsPageDisplay {
  const bots = useBots()
  const workspaceKey = useAppStoreFields(
    workspaceKeyFields,
    (s) => s.activeWorkspaceKey ?? s.activeWorktreeId
  )
  const frontTab = useAppStoreFields(activeWorkspaceTabFields, selectActiveWorkspaceTab)
  const group = useBotGroupForWorkspace(workspaceKey)
  const bot = workspaceKey ? findBotByWorkspace(bots, workspaceKey) : null

  if (detail.kind === 'opening') {
    return { kind: 'opening', name: nameOfLocation(detail.location) }
  }
  if (detail.kind === 'failed') {
    return { kind: 'failed', name: nameOfLocation(detail.location) }
  }
  if (detail.kind === 'owned') {
    return {
      kind: 'owned',
      name: nameOfLocation(detail.location),
      windowKey: detail.windowKey,
      scope: detail.scope
    }
  }
  const owner = bot ?? group
  if (!owner) {
    return { kind: 'empty' }
  }
  if (!projectable(frontTab)) {
    return { kind: 'non-chat', bot, group }
  }
  return { kind: 'chat', tab: frontTab, bot, group }
}
