import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { moveTabToGroup } from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import type { TabGroupLayoutNode } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { focusWorkspacePane } from './focus-workspace-pane'
import {
  EMPTY_WORKSPACE_SPLIT,
  neighborSplitColumn,
  removeSplitColumn,
  type WorkspaceSplitColumn
} from './workspace-split-state'
import { countSplitPanes, isSplitColumn } from './workspace-split-selectors'

const LAYOUT_OWNER_ANSWER_MS = 5_000

function paneOrder(layout: TabGroupLayoutNode | null | undefined): string[] {
  if (!layout) {
    return []
  }
  return layout.type === 'leaf'
    ? [layout.groupId]
    : [...paneOrder(layout.first), ...paneOrder(layout.second)]
}

export function focusSplitColumn(column: WorkspaceSplitColumn): void {
  useAppStore.getState().setActiveWorktree(column.workspaceId, column.hostId ?? undefined, {
    skipActivationSpawn: true
  })
}

/** Takes a pane out of the split; its sessions stay open and keep running. */
export function closeSplitPane(worktreeId: string, groupId: string): void {
  const state = useAppStore.getState()
  state.updateWorkspaceSplit((split) =>
    split.expandedGroupId ? { ...split, expandedGroupId: null } : split
  )
  const groupIds = (state.groupsByWorktree[worktreeId] ?? []).map((group) => group.id)
  if (groupIds.length > 1) {
    const order = paneOrder(state.layoutByWorktree[worktreeId]).filter((id) =>
      groupIds.includes(id)
    )
    const index = order.indexOf(groupId)
    const target = order[index - 1] ?? order[index + 1] ?? groupIds.find((id) => id !== groupId)
    if (target) {
      mergePanes(worktreeId, [groupId], target)
    }
    return
  }
  if (!isSplitColumn(state, worktreeId)) {
    return
  }
  const neighbor = neighborSplitColumn(state.workspaceSplit, worktreeId)
  if (neighbor && state.activeWorktreeId === worktreeId) {
    focusSplitColumn(neighbor)
  }
  useAppStore.getState().updateWorkspaceSplit((split) => removeSplitColumn(split, worktreeId))
}

/** Leaves only the focused pane; false when nothing was split. */
export function exitSplitView(): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId || countSplitPanes(state) < 2) {
    return false
  }
  state.updateWorkspaceSplit(() => EMPTY_WORKSPACE_SPLIT)
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const focused = state.activeGroupIdByWorktree[worktreeId] ?? groups[0]?.id
  const others = groups.map((group) => group.id).filter((id) => id !== focused)
  if (focused && others.length > 0) {
    mergePanes(worktreeId, others, focused)
  }
  return true
}

export function toggleExpandedPane(worktreeId: string, groupId: string): void {
  focusWorkspacePane(worktreeId, groupId)
  useAppStore.getState().updateWorkspaceSplit((split) => ({
    ...split,
    expandedGroupId: split.expandedGroupId === groupId ? null : groupId
  }))
}

/** Moves every tab of the source panes into the target, which keeps showing its own tab. */
function mergePanes(worktreeId: string, sourceIds: readonly string[], targetId: string): void {
  const state = useAppStore.getState()
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const keptTabId = groups.find((group) => group.id === targetId)?.activeTabId ?? null
  const focusedId = state.activeGroupIdByWorktree[worktreeId]
  const moving = groups
    .filter((group) => sourceIds.includes(group.id))
    .flatMap((group) => group.tabOrder)
  for (const id of sourceIds) {
    if (!groups.find((group) => group.id === id)?.tabOrder.length) {
      state.closeEmptyGroup(worktreeId, id)
    }
  }
  if (moving.length === 0) {
    return
  }
  const settle = (): boolean => {
    const now = useAppStore.getState()
    const waiting = now.unifiedTabsByWorktree[worktreeId]?.some(
      (tab) => moving.includes(tab.id) && tab.groupId !== targetId
    )
    if (waiting) {
      return false
    }
    // Moving a tab selects it; put back what the user was looking at.
    if (keptTabId) {
      now.activateTab(keptTabId, { worktreeId })
    }
    if (focusedId && focusedId !== targetId && !sourceIds.includes(focusedId)) {
      now.focusGroup(worktreeId, focusedId)
    }
    return true
  }
  const stop = (): void => {
    unsubscribe()
    window.clearTimeout(timer)
  }
  let armed = false
  // Main can own the layout, and then draws the moves a frame later.
  const unsubscribe = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    if (armed && settle()) {
      stop()
    }
  })
  const timer = window.setTimeout(() => stop(), LAYOUT_OWNER_ANSWER_MS)
  for (const unifiedTabId of moving) {
    moveTabToGroup({ worktreeId, unifiedTabId, groupId: targetId }, undefined, {
      refused: stop,
      moveHere: (move) => move()
    })
  }
  armed = true
  if (settle()) {
    stop()
  }
}
