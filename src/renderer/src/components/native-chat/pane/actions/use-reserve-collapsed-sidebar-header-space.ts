import { useAppStoreFields } from '@/store/use-app-store-keys'
import {
  WORKSPACE_SPLIT_KEYS,
  selectExpandedGroupId,
  selectSplitColumns
} from '@/lib/workspace/split-view/workspace-split-selectors'
import { resolveTabGroupEdgesById } from '../../../tab-group/panel/tab-group-frame'
import { isPersonWorkspaceKey } from '../../../../../../shared/workspace/identity/person-workspace-key'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'

/** Whether this pane's top-left corner lies under the collapsed sidebar's floating controls; the pane is named by its group or by a tab in it. */
export function useReserveCollapsedSidebarHeaderSpace(
  worktreeId: string | null,
  pane: { groupId?: string; tabId?: string }
): boolean {
  const { tabId } = pane
  return useAppStoreFields(
    ['groupsByWorktree', 'layoutByWorktree', 'sidebarOpen', ...WORKSPACE_SPLIT_KEYS],
    (state) => {
      if (state.sidebarOpen || !worktreeId) {
        return false
      }
      const groupId =
        pane.groupId ??
        (tabId
          ? state.groupsByWorktree[worktreeId]?.find((group) => group.tabOrder.includes(tabId))?.id
          : undefined)
      if (!groupId) {
        return false
      }
      const columns = selectSplitColumns(state)
      const leadingWorkspaceId =
        columns.length > 0 && selectExpandedGroupId(state) === null
          ? columns[0]?.workspaceId
          : state.activeWorktreeId
      const edges = resolveTabGroupEdgesById(state.layoutByWorktree[worktreeId]).get(groupId)
      return (
        !isPersonWorkspaceKey(worktreeId) &&
        worktreeId !== FLOATING_TERMINAL_WORKTREE_ID &&
        leadingWorkspaceId === worktreeId &&
        edges?.top === true &&
        edges?.left === true
      )
    }
  )
}
