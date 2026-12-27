import { useAppStoreFields } from '@/store/use-app-store-keys'
import {
  WORKSPACE_SPLIT_KEYS,
  isSplitColumn
} from '@/lib/workspace/split-view/workspace-split-selectors'
import {
  ALL_OUTER_EDGES,
  resolveTabGroupEdgesById,
  tabGroupOuterEdgeAttributes,
  tabGroupPaneFrameAttributes,
  type TabGroupOuterEdgeAttributes,
  type TabGroupPaneFrameAttributes
} from '../panel/tab-group-frame'

const EDGE_TOP = 1
const EDGE_RIGHT = 2
const EDGE_BOTTOM = 4
const EDGE_LEFT = 8
const HAS_SPLIT = 16

export type TabGroupOverlayFrameAttributes = TabGroupPaneFrameAttributes &
  TabGroupOuterEdgeAttributes & {
    /** The overlay sits in a split pane's card and takes its corners (main.css). */
    'data-split-pane-overlay': '' | undefined
  }

/** Pane-card frame and outer-edge attributes derived once from the split tree for every worktree-level overlay host. */
export function useTabGroupOverlayFrame(
  worktreeId: string,
  groupId?: string
): TabGroupOverlayFrameAttributes {
  // Pack into a single bitmask so Zustand compares by primitive equality and skips unrelated re-renders.
  const mask = useAppStoreFields(['layoutByWorktree', ...WORKSPACE_SPLIT_KEYS], (state) => {
    const layout = state.layoutByWorktree?.[worktreeId]
    const edges =
      groupId !== undefined
        ? (resolveTabGroupEdgesById(layout).get(groupId) ?? ALL_OUTER_EDGES)
        : ALL_OUTER_EDGES
    return (
      (edges.top ? EDGE_TOP : 0) |
      (edges.right ? EDGE_RIGHT : 0) |
      (edges.bottom ? EDGE_BOTTOM : 0) |
      (edges.left ? EDGE_LEFT : 0) |
      // Like the group itself (TabGroupSplitNodeTree): split in its own layout, or one of the row's columns.
      (layout?.type === 'split' || isSplitColumn(state, worktreeId) ? HAS_SPLIT : 0)
    )
  })
  const hasSplitGroups = (mask & HAS_SPLIT) !== 0
  return {
    ...tabGroupPaneFrameAttributes(hasSplitGroups),
    'data-split-pane-overlay': hasSplitGroups ? '' : undefined,
    ...tabGroupOuterEdgeAttributes({
      top: (mask & EDGE_TOP) !== 0,
      right: (mask & EDGE_RIGHT) !== 0,
      bottom: (mask & EDGE_BOTTOM) !== 0,
      left: (mask & EDGE_LEFT) !== 0
    })
  }
}
