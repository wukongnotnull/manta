import { useLiveTerminalTabTitle } from '@/store/keyed-subscriptions/use-keyed-store-hooks'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useShallow } from '@/store/shallow'
import {
  resolveTerminalTabTitle,
  resolveUnifiedTabLabel
} from '../../../../../shared/workspace-layout/tab-groups/tab-title-resolution'
import { SessionSplitPaneExpandButton, SessionSplitPaneTitle } from './SessionSplitPaneControls'

/** The header of a split pane without one of its own: a terminal, browser or editor. */
export function SessionSplitPaneHeader({
  worktreeId,
  groupId,
  focused
}: {
  worktreeId: string
  groupId: string
  focused: boolean
}): React.JSX.Element | null {
  const { tab, terminal } = useAppStoreFields(
    ['groupsByWorktree', 'unifiedTabsByWorktree', 'tabsByWorktree'],
    useShallow((state) => {
      const activeTabId = state.groupsByWorktree[worktreeId]?.find(
        (group) => group.id === groupId
      )?.activeTabId
      const shown = state.unifiedTabsByWorktree[worktreeId]?.find((item) => item.id === activeTabId)
      return {
        tab: shown,
        terminal:
          shown?.contentType === 'terminal'
            ? state.tabsByWorktree[worktreeId]?.find((item) => item.id === shown.entityId)
            : undefined
      }
    })
  )
  const generatedTitles = useAppStoreKey(
    'settings',
    (settings) => settings?.tabAutoGenerateTitle === true
  )
  const liveTitle = useLiveTerminalTabTitle(terminal?.id, terminal?.title ?? '')
  const title = terminal
    ? resolveTerminalTabTitle({ ...terminal, title: liveTitle }, generatedTitles, liveTitle)
    : resolveUnifiedTabLabel(tab, generatedTitles)
  return (
    <header
      // The chat header's height (native-chat-appearance.css), so neighboring panes line up.
      data-session-split-header=""
      data-focused={focused ? '' : undefined}
      className="flex h-(--app-header-height) shrink-0 items-center gap-2 border-b border-border pr-2.5 pl-3"
    >
      <div className="flex min-w-0 flex-1 items-center">
        <SessionSplitPaneTitle
          worktreeId={worktreeId}
          groupId={groupId}
          tabId={terminal?.id ?? tab?.id ?? ''}
          title={title ?? ''}
        />
      </div>
      <SessionSplitPaneExpandButton worktreeId={worktreeId} groupId={groupId} />
    </header>
  )
}
