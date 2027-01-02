import { chatTabCloseAction } from '@/lib/workspace/tabs/close/chat-tab-close-action'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { useTabGroupTabCloseCommands } from '../../../tab-group/workspace-model/useTabGroupTabCloseCommands'
import { runNativeChatSplitTarget } from '../routing/native-chat-layout-actions'
import { useBotForChatTab } from '../../../bots/bot-workspace'
import { isBotHomeTab } from '../../../../../../shared/bots/bot-home-tab'
import type { Tab, TabGroup } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'

const EMPTY_TABS: Tab[] = []
const EMPTY_GROUPS: TabGroup[] = []

/** A bot's Home stays open, as its tab's close is locked; a pinned tab closes only as one of several groups. */
export function canCloseChatPane(
  groupCount: number,
  tab: Tab | undefined,
  lockedHome: boolean
): boolean {
  if (lockedHome) {
    return false
  }
  return groupCount > 1 || !tab?.isPinned
}

export function useStructuredChatPaneActions(tabId: string, worktreeId: string, groupId: string) {
  const tabs = useAppStoreEntry('unifiedTabsByWorktree', worktreeId, (value) => value ?? EMPTY_TABS)
  const groups = useAppStoreEntry('groupsByWorktree', worktreeId, (value) => value ?? EMPTY_GROUPS)
  const tab = tabs.find((candidate) => candidate.id === tabId && candidate.groupId === groupId)
  // The row's test, on a subscribed catalog: the close command asks the same, so the pane never
  // offers a close that does nothing.
  const bot = useBotForChatTab(worktreeId, tab?.executionHostId)
  const lockedHome = tab !== undefined && isBotHomeTab(tab, bot)
  const { closeItem } = useTabGroupTabCloseCommands({ worktreeId })
  const action =
    tab?.contentType === 'agent-session' && canCloseChatPane(groups.length, tab, lockedHome)
      ? chatTabCloseAction(tab, tabs, groups.length)
      : null
  return {
    onSplitRight: () =>
      runNativeChatSplitTarget({ kind: 'workspace-tab', unifiedTabId: tabId, groupId }, 'right'),
    onSplitDown: () =>
      runNativeChatSplitTarget({ kind: 'workspace-tab', unifiedTabId: tabId, groupId }, 'down'),
    canClosePane: action === 'close-pane',
    canArchive: action === 'archive',
    onClosePane: () => closeItem(tabId)
  }
}
