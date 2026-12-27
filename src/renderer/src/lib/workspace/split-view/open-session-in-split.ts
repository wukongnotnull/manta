import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { moveTabToNewPaneColumn } from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import { workspaceTabs } from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { getResolvedExecutionHostIdForWorktree } from '@/lib/workspace/ownership/resolved-worktree-execution-host'
import { addSplitColumn, removeSplitColumn } from './workspace-split-state'
import {
  countPanesAcross,
  countSplitPanes,
  selectVisibleWorkspaceIds
} from './workspace-split-selectors'

/** Shows a session beside the current one; `activate` opens it the way its sidebar row does. */
export function openSessionInSplit({
  worktreeId,
  tabId,
  activate
}: {
  worktreeId: string
  /** The row's tab: a unified tab id, or the terminal a unified tab shows. */
  tabId: string
  activate: () => void
}): void {
  const state = useAppStore.getState()
  const current = state.activeWorktreeId
  if (!current || state.activeView !== 'terminal') {
    activate()
    return
  }
  if (selectVisibleWorkspaceIds(state).includes(worktreeId)) {
    splitWithinWorkspace(worktreeId, tabId, activate)
    return
  }
  const panesAcross = selectVisibleWorkspaceIds(state).reduce(
    (count, id) => count + countPanesAcross(state.layoutByWorktree[id]),
    0
  )
  state.updateWorkspaceSplit((split) =>
    addSplitColumn(
      split,
      { workspaceId: current, hostId: state.activeWorkspaceExecutionHostId },
      {
        workspaceId: worktreeId,
        hostId: getResolvedExecutionHostIdForWorktree(state, worktreeId)
      },
      panesAcross
    )
  )
  activate()
  // Another window can own the workspace; its activation goes there and leaves nothing to show here.
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    useAppStore.getState().updateWorkspaceSplit((split) => removeSplitColumn(split, worktreeId))
  }
}

function splitWithinWorkspace(worktreeId: string, tabId: string, activate: () => void): void {
  const state = useAppStore.getState()
  const tab = workspaceTabs(state.unifiedTabsByWorktree, worktreeId)?.find(
    (candidate) => candidate.id === tabId || candidate.entityId === tabId
  )
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const shown = groups.some((group) => group.id === tab?.groupId && group.activeTabId === tab?.id)
  if (!tab || shown) {
    if (tab && countSplitPanes(state) === 1) {
      toast(
        translate(
          'sidebar.projectSessions.splitNeedsAnotherSession',
          'Choose another session for split view'
        )
      )
      return
    }
    activate()
    return
  }
  const besideGroupId = state.activeGroupIdByWorktree[worktreeId] ?? tab.groupId
  activateWorkspaceOnly(worktreeId)
  // The move selects the tab in its new pane once the layout's owner has drawn it.
  if (
    !moveTabToNewPaneColumn({
      worktreeId,
      unifiedTabId: tab.id,
      groupId: tab.groupId,
      besideGroupId,
      direction: 'right'
    })
  ) {
    activate()
  }
}

function activateWorkspaceOnly(worktreeId: string): void {
  const state = useAppStore.getState()
  if (state.activeWorktreeId !== worktreeId) {
    const hostId = getResolvedExecutionHostIdForWorktree(state, worktreeId)
    state.setActiveWorktree(worktreeId, hostId ?? undefined, { skipActivationSpawn: true })
  }
}
