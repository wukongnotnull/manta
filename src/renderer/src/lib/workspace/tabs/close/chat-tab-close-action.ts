import { isPersonWorkspaceKey } from '../../../../../../shared/workspace/identity/person-workspace-key'
import type { Tab } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'

export function chatTabCloseAction(tab: Tab): 'archive' | null {
  return isPersonWorkspaceKey(tab.worktreeId) ? null : 'archive'
}
