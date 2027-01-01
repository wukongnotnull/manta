import { useTerminalLinkActionDismissal } from '../links/use-terminal-link-action-dismissal'
import { useHostTerminalLayoutReconciliation } from '../layout/reconciliation/use-host-terminal-layout-reconciliation'
import { cancelPendingPaneSizeRefreshFrames } from '../layout/expand/expanded-pane-layout'
import { safeFit } from '@/lib/pane-manager/terminal-fit/pane-fit'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useTerminalPaneProcessExitActions } from './use-terminal-pane-process-exit-actions'
import type { TerminalPaneMountedController } from '../mounting/use-terminal-pane-lifecycle-stage'

export function useTerminalPaneReconciliation(controller: TerminalPaneMountedController) {
  const {
    closeTerminalLinkActions,
    executeClosePane,
    hostRetiredLeafIdsRef,
    isActive,
    isRendererVisible,
    managerRef,
    terminalManager,
    paneCount,
    paneLayoutRevision,
    paneTransportsRef,
    pendingPaneSizeRefreshFrameIdsRef,
    persistLayoutSnapshot,
    ptyRecoveryStatesByPaneId,
    restoredLayout,
    suppressLayoutPersistRef,
    tabId,
    worktreeId
  } = controller
  // Retain the last host layout to prove leaf retirement, which may wait for PTY exit.
  const hostLayoutLeafIdsRef = useRef<ReadonlySet<string>>(new Set())

  useTerminalLinkActionDismissal({
    closeTerminalLinkActions,
    isActive,
    isRendererVisible,
    paneLayoutRevision
  })

  useHostTerminalLayoutReconciliation({
    terminalManager,
    executeClosePane,
    hostRetiredLeafIdsRef,
    isActive,
    managerRef,
    paneCount,
    paneTransportsRef,
    persistLayoutSnapshot,
    ptyRecoveryStatesByPaneId,
    restoredLayout,
    suppressLayoutPersistRef,
    worktreeId,
    hostLayoutLeafIdsRef
  })

  useLayoutEffect(() => {
    if (!terminalManager || managerRef.current !== terminalManager) {
      return
    }
    const frame = requestAnimationFrame(() => {
      const manager = managerRef.current
      if (!manager) {
        return
      }
      for (const pane of manager.getPanes()) {
        safeFit(pane)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [managerRef, terminalManager, paneCount, tabId])

  useEffect(
    () => () => cancelPendingPaneSizeRefreshFrames({ pendingPaneSizeRefreshFrameIdsRef }),
    [pendingPaneSizeRefreshFrameIdsRef]
  )

  const processExitActions = useTerminalPaneProcessExitActions(controller)

  return processExitActions
}
