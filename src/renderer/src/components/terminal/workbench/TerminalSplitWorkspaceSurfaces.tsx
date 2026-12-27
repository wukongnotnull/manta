import { useEffect } from 'react'
import { terminalViewMountTabIds } from '../workspace-mounting/terminal-provider-probe-holds'
import { useAnyBrowserGuestNeedsPaint } from '../../browser-pane/host-guest/retention/browser-guest-paint-retention'
import { NativeChatSurfaceHost } from '../../native-chat/pane/routing/NativeChatSurfaceHost'
import { WorktreeSplitSurface } from './TerminalWorktreeSplitSurface'
import { selectParkedEquivalentMountTabIds } from '../workspace-mounting/startup-terminal-tab-hold'
import { hasPendingBackgroundMounts } from '../workspace-mounting/activation-deferred-tab-admission'
import { WorkspaceSplitSeam } from './WorkspaceSplitSeam'
import {
  MIN_SPLIT_PANE_WIDTH_PX,
  splitColumnStyle,
  splitColumnVariables
} from './workspace-split-geometry'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useShallow } from '@/store/shallow'
import {
  WORKSPACE_SPLIT_KEYS,
  countPanesAcross,
  countSplitPanes,
  selectExpandedGroupId,
  selectSplitColumns
} from '@/lib/workspace/split-view/workspace-split-selectors'
import type { TerminalController } from './use-terminal-controller'

const COLUMN_STYLES: React.CSSProperties[] = []

/** One object per position, so a memoized surface keeps its props while other columns change. */
function columnStyle(index: number): React.CSSProperties {
  return (COLUMN_STYLES[index] ??= splitColumnStyle(index))
}

export function TerminalSplitWorkspaceSurfaces({
  controller
}: {
  controller: TerminalController
}): React.JSX.Element | null {
  const {
    activationDeferredMountTabIdsByWorktreeRef,
    activeGroupIdByWorktree,
    activeView,
    activityTerminalPortals,
    anyMountedWorktreeHasLayout,
    backgroundMountTabIdsByWorktreeRef,
    probeHoldsByWorktreeRef,
    effectiveActiveLayout,
    effectiveParkedTerminalWorktreeIds,
    forceParkedTerminalWorktreeIds,
    getEffectiveLayoutForWorktree,
    prewarmLeasesRef,
    measurableBackgroundWorktreeIdsRef,
    mountedWorktreeIdsRef,
    renderedActiveWorktreeId,
    startupTerminalTabHold,
    workspaceSurfaces
  } = controller
  // Every browser guest has this and TerminalSurface as ancestors; both must allow compositing for remote control to receive frames.
  const retainBrowserGuestPaint = useAnyBrowserGuestNeedsPaint(!effectiveActiveLayout)
  const split = useAppStoreKey('workspaceSplit')
  const columns = useAppStoreFields(WORKSPACE_SPLIT_KEYS, useShallow(selectSplitColumns))
  const expandedGroupId = useAppStoreFields(
    ['groupsByWorktree', ...WORKSPACE_SPLIT_KEYS],
    selectExpandedGroupId
  )
  const showsSplitPanes = useAppStoreFields(
    ['groupsByWorktree', ...WORKSPACE_SPLIT_KEYS],
    (state) => countSplitPanes(state) > 1
  )
  const focusedGroupId = renderedActiveWorktreeId
    ? activeGroupIdByWorktree[renderedActiveWorktreeId]
    : undefined
  const isRowSplit = columns.length > 1 && expandedGroupId === null
  // A narrow window scrolls the row, so bring the pane the user moved to into view.
  useEffect(() => {
    if (isRowSplit && focusedGroupId) {
      document
        .querySelector(`[data-tab-group-body-id="${CSS.escape(focusedGroupId)}"]`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }, [columns.length, focusedGroupId, isRowSplit])
  if (!anyMountedWorktreeHasLayout) {
    return null
  }
  // An expanded pane fills the row; the other columns stay mounted behind it.
  const shownColumns = expandedGroupId === null ? columns : []
  const isSplit = shownColumns.length > 1
  const paneCounts = shownColumns.map((column) =>
    countPanesAcross(getEffectiveLayoutForWorktree(column.workspaceId))
  )
  const activeChatWorktreeId =
    activeView === 'terminal' && Boolean(effectiveActiveLayout) ? renderedActiveWorktreeId : null
  return (
    <div
      className={`relative flex flex-1 min-w-0 min-h-0 overflow-y-hidden scrollbar-sleek ${
        isSplit ? 'overflow-x-auto' : 'overflow-x-hidden'
      }${
        effectiveActiveLayout
          ? ''
          : retainBrowserGuestPaint
            ? ' opacity-0 pointer-events-none'
            : ' hidden'
      }`}
    >
      <div
        // Split panes are cards on a tinted row (main.css).
        data-split-view-row={showsSplitPanes ? 'split' : ''}
        className="relative flex min-h-0 flex-1"
        style={{
          minWidth: isSplit
            ? paneCounts.reduce((sum, count) => sum + count, 0) * MIN_SPLIT_PANE_WIDTH_PX
            : 0,
          ...splitColumnVariables(shownColumns)
        }}
      >
        {workspaceSurfaces
          .filter((workspace) => mountedWorktreeIdsRef.current.has(workspace.id))
          .map((workspace) => {
            const layout = getEffectiveLayoutForWorktree(workspace.id)
            if (!layout) {
              return null
            }
            const columnIndex = shownColumns.findIndex(
              (column) => column.workspaceId === workspace.id
            )
            const isVisible =
              activeView === 'terminal' &&
              (isSplit ? columnIndex !== -1 : workspace.id === renderedActiveWorktreeId)
            const shouldMeasureHiddenWorktree =
              !isVisible && measurableBackgroundWorktreeIdsRef.current.has(workspace.id)
            const shouldColdParkTerminalPanes =
              !isVisible &&
              !shouldMeasureHiddenWorktree &&
              effectiveParkedTerminalWorktreeIds.has(workspace.id)
            return (
              <WorktreeSplitSurface
                key={`tab-groups-${workspace.id}`}
                worktreeId={workspace.id}
                worktreePath={workspace.path}
                layout={layout}
                focusedGroupId={
                  isSplit && workspace.id !== renderedActiveWorktreeId
                    ? undefined
                    : activeGroupIdByWorktree[workspace.id]
                }
                isVisible={isVisible}
                columnStyle={isSplit && columnIndex !== -1 ? columnStyle(columnIndex) : undefined}
                shouldMeasureHiddenWorktree={shouldMeasureHiddenWorktree}
                prewarmStage={
                  shouldMeasureHiddenWorktree
                    ? (prewarmLeasesRef.current.get(workspace.id) ?? null)
                    : null
                }
                shouldColdParkTerminalPanes={shouldColdParkTerminalPanes}
                isForceParked={forceParkedTerminalWorktreeIds.has(workspace.id)}
                activityTerminalPortals={activityTerminalPortals}
                backgroundMountTabIds={terminalViewMountTabIds(
                  probeHoldsByWorktreeRef.current,
                  backgroundMountTabIdsByWorktreeRef.current,
                  workspace.id
                )}
                hasPendingBackgroundMounts={hasPendingBackgroundMounts(
                  backgroundMountTabIdsByWorktreeRef.current.get(workspace.id) ?? null
                )}
                activationDeferredMountTabIds={selectParkedEquivalentMountTabIds(
                  activationDeferredMountTabIdsByWorktreeRef.current.get(workspace.id),
                  startupTerminalTabHold,
                  workspace.id
                )}
              />
            )
          })}
        <NativeChatSurfaceHost
          activeWorktreeId={activeChatWorktreeId}
          isTerminalViewActive={activeView === 'terminal'}
        />
        {isSplit && activeView === 'terminal'
          ? shownColumns
              .slice(1)
              .map((column, index) => (
                <WorkspaceSplitSeam
                  key={column.workspaceId}
                  split={split}
                  index={index + 1}
                  paneCounts={paneCounts}
                />
              ))
          : null}
      </div>
    </div>
  )
}
