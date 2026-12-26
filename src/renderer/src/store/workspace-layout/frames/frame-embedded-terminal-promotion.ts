import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import type { AppState } from '../../types'
import type { LayoutFrameSlices } from './workspace-layout-frame-slices'

/** Main cannot distinguish an embedded backing PTY from a spilled runtime terminal; keep that projection out of the visible tab model. */
export function withoutEmbeddedTerminalFramePromotion(
  state: Pick<AppState, 'tabsByWorktree'>,
  built: LayoutFrameSlices,
  keys: readonly string[]
): LayoutFrameSlices {
  let tabsByWorktree = built.tabsByWorktree
  let unifiedTabsByWorktree = built.unifiedTabsByWorktree
  let groupsByWorktree = built.groupsByWorktree
  let activeTabIdByWorktree = built.activeTabIdByWorktree
  let changed = false

  for (const key of keys) {
    const embeddedIds = new Set(
      (state.tabsByWorktree[key] ?? []).filter(isEmbeddedTerminalTab).map((tab) => tab.id)
    )
    if (embeddedIds.size === 0) {
      continue
    }
    const isEmbeddedId = (id: string): boolean => embeddedIds.has(id)

    const rows = tabsByWorktree[key]
    if (rows?.some((row) => isEmbeddedId(row.id))) {
      if (tabsByWorktree === built.tabsByWorktree) {
        tabsByWorktree = { ...tabsByWorktree }
      }
      tabsByWorktree[key] = rows.filter((row) => !isEmbeddedId(row.id))
      changed = true
    }

    const unified = unifiedTabsByWorktree[key]
    if (
      unified?.some(
        (tab) =>
          tab.contentType === 'terminal' && (isEmbeddedId(tab.entityId) || isEmbeddedId(tab.id))
      )
    ) {
      if (unifiedTabsByWorktree === built.unifiedTabsByWorktree) {
        unifiedTabsByWorktree = { ...unifiedTabsByWorktree }
      }
      unifiedTabsByWorktree[key] = unified.filter(
        (tab) =>
          tab.contentType !== 'terminal' || (!isEmbeddedId(tab.entityId) && !isEmbeddedId(tab.id))
      )
      changed = true
    }

    const groups = groupsByWorktree[key]
    if (groups) {
      let groupsChanged = false
      const nextGroups = groups.map((group) => {
        const touchesEmbedded =
          group.tabOrder.some(isEmbeddedId) ||
          (group.activeTabId !== null && isEmbeddedId(group.activeTabId)) ||
          (group.recentTabIds ?? []).some(isEmbeddedId)
        if (!touchesEmbedded) {
          return group
        }
        const tabOrder = group.tabOrder.filter((id) => !isEmbeddedId(id))
        const recentTabIds = group.recentTabIds?.filter((id) => !isEmbeddedId(id))
        const activeTabId =
          group.activeTabId !== null && isEmbeddedId(group.activeTabId)
            ? (recentTabIds?.at(-1) ?? tabOrder[0] ?? null)
            : group.activeTabId
        groupsChanged = true
        return {
          ...group,
          activeTabId,
          tabOrder,
          ...(group.recentTabIds ? { recentTabIds } : {})
        }
      })
      if (groupsChanged) {
        if (groupsByWorktree === built.groupsByWorktree) {
          groupsByWorktree = { ...groupsByWorktree }
        }
        groupsByWorktree[key] = nextGroups
        changed = true
      }
    }

    const activeTabId = activeTabIdByWorktree[key]
    if (activeTabId && isEmbeddedId(activeTabId)) {
      if (activeTabIdByWorktree === built.activeTabIdByWorktree) {
        activeTabIdByWorktree = { ...activeTabIdByWorktree }
      }
      activeTabIdByWorktree[key] = null
      changed = true
    }
  }

  return changed
    ? { ...built, tabsByWorktree, unifiedTabsByWorktree, groupsByWorktree, activeTabIdByWorktree }
    : built
}
