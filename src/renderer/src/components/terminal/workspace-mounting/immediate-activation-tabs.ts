import { useAppStore } from '../../../store/index'
import type { Tab, TabGroup } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-types'
import type { ActivityTerminalPortalTarget } from '../../activity/terminal-portal/activity-terminal-portal'
import { revealActivationDeferredTabs } from './background-terminal-worktree-mount'
import { touchMountedWorktreeRecency } from './mounted-worktree-lru-eviction'
import type { TerminalParkingFoundation } from './use-terminal-parking-foundation'

/** Terminal tabs that must mount immediately on workspace activation (visible terminal tabs, portals, or pending startups). */
export function collectImmediateActivationTerminalTabIds(args: {
  worktreeId: string
  worktreeTabs: readonly Pick<TerminalTab, 'id'>[]
  worktreeGroups: readonly Pick<TabGroup, 'activeTabId'>[]
  unifiedTabs: readonly Pick<Tab, 'id' | 'contentType' | 'entityId'>[]
  currentActiveTabId: string | null
  rememberedActiveTabId: string | null | undefined
  currentActiveTabType: string | undefined
  activityTerminalPortals: readonly Pick<ActivityTerminalPortalTarget, 'worktreeId' | 'tabId'>[]
  pendingStartupByTabId: Readonly<Record<string, unknown>>
}): Set<string> {
  const immediateTabIds = new Set<string>()
  if (args.worktreeGroups.length > 0) {
    const unifiedTabById = new Map(
      args.unifiedTabs.map((unifiedTab) => [unifiedTab.id, unifiedTab])
    )
    for (const group of args.worktreeGroups) {
      if (!group.activeTabId) {
        continue
      }
      const activeUnifiedTab = unifiedTabById.get(group.activeTabId)
      if (activeUnifiedTab?.contentType === 'terminal') {
        immediateTabIds.add(group.activeTabId)
        immediateTabIds.add(activeUnifiedTab.entityId)
      }
    }
  } else if (args.currentActiveTabType === 'terminal') {
    if (args.currentActiveTabId) {
      immediateTabIds.add(args.currentActiveTabId)
    }
    if (args.rememberedActiveTabId) {
      immediateTabIds.add(args.rememberedActiveTabId)
    }
  }
  for (const portal of args.activityTerminalPortals) {
    if (portal.worktreeId === args.worktreeId) {
      immediateTabIds.add(portal.tabId)
    }
  }
  for (const tab of args.worktreeTabs) {
    if (args.pendingStartupByTabId[tab.id] !== undefined) {
      immediateTabIds.add(tab.id)
    }
  }
  return immediateTabIds
}

/** Other split view columns were activated when added; a tab they show later must still leave its deferral. */
export function revealSplitColumnTabs(controller: TerminalParkingFoundation): void {
  const mounted = controller.mountedWorktreeIdsRef.current
  for (const worktreeId of controller.visibleWorktreeIds) {
    if (worktreeId === controller.renderedActiveWorktreeId || !mounted.has(worktreeId)) {
      continue
    }
    const worktreeTabs = controller.tabsByWorktree[worktreeId] ?? []
    revealActivationDeferredTabs({
      restrictions: controller.backgroundMountTabIdsByWorktreeRef.current,
      deferredMountTabIdsByWorktree: controller.activationDeferredMountTabIdsByWorktreeRef.current,
      worktreeId,
      allTabIds: worktreeTabs.map((tab) => tab.id),
      immediateTabIds: collectImmediateActivationTerminalTabIds({
        worktreeId,
        worktreeTabs,
        worktreeGroups: controller.groupsByWorktree[worktreeId] ?? [],
        unifiedTabs: useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? [],
        currentActiveTabId: null,
        rememberedActiveTabId: controller.activeTabIdByWorktree[worktreeId],
        currentActiveTabType: 'terminal',
        activityTerminalPortals: controller.activityTerminalPortals,
        pendingStartupByTabId: controller.pendingStartupByTabId
      })
    })
    touchMountedWorktreeRecency(mounted, worktreeId)
  }
}
