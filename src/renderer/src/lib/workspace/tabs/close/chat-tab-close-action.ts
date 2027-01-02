import { isPersonWorkspaceKey } from '../../../../../../shared/workspace/identity/person-workspace-key'
import type { Tab } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'

export function chatTabCloseAction(
  tab: Tab,
  tabs: readonly Tab[],
  groupCount: number
): 'archive' | 'close-pane' | null {
  if (
    groupCount > 1 &&
    !tabs.some((other) => other.groupId === tab.groupId && other.id !== tab.id)
  ) {
    return 'close-pane'
  }
  return isPersonWorkspaceKey(tab.worktreeId) ? null : 'archive'
}
