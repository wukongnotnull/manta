import { isArchivableWorkspace } from '../../../../../../shared/agent-session/session-archive'
import type { Tab } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'

export function chatTabCloseAction(tab: Tab): 'archive' | null {
  return isArchivableWorkspace(tab.worktreeId) ? 'archive' : null
}
