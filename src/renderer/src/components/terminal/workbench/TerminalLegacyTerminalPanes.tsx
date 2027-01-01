import { terminalViewMountTabIds } from '../workspace-mounting/terminal-provider-probe-holds'
import { isEmbeddedTerminalTab } from '../../../../../shared/workspace-layout/terminal-tab-embedded'
import TerminalPane from '../../terminal-pane/TerminalPane'
import { TerminalRestoringPlaceholder } from '../../terminal-pane/mounting/TerminalRestoringPlaceholder'
import { shouldMountBackgroundWorktreeTab } from '../workspace-mounting/background-terminal-worktree-mount'
import type { TerminalController } from './use-terminal-controller'

export function TerminalLegacyTerminalPanes({
  controller
}: {
  controller: TerminalController
}): React.JSX.Element {
  const {
    activeTabId,
    activeTabType,
    activeView,
    backgroundMountTabIdsByWorktreeRef,
    probeHoldsByWorktreeRef,
    effectiveParkedTerminalWorktreeIds,
    evictionExemptTerminalTabIds,
    handleCloseTab,
    handlePtyExit,
    measurableBackgroundWorktreeIdsRef,
    mountedWorktreeIdsRef,
    renderedActiveWorktreeId,
    tabsByWorktree,
    worktreeBrowserTabs,
    worktreeFiles,
    workspaceSurfaces
  } = controller
  return (
    <div
      className={`relative flex-1 min-h-0 overflow-hidden ${
        (activeTabType === 'editor' && worktreeFiles.length > 0) ||
        (activeTabType === 'browser' && worktreeBrowserTabs.length > 0) ||
        activeTabType === 'simulator'
          ? 'hidden'
          : ''
      }`}
    >
      {workspaceSurfaces
        .filter((workspace) => mountedWorktreeIdsRef.current.has(workspace.id))
        .map((workspace) => {
          const mountTabIds = terminalViewMountTabIds(
            probeHoldsByWorktreeRef.current,
            backgroundMountTabIdsByWorktreeRef.current,
            workspace.id
          )
          const isVisible = activeView === 'terminal' && workspace.id === renderedActiveWorktreeId
          const shouldMeasureHiddenWorktree =
            !isVisible && measurableBackgroundWorktreeIdsRef.current.has(workspace.id)
          const shouldColdParkTerminalPanes =
            !isVisible &&
            !shouldMeasureHiddenWorktree &&
            effectiveParkedTerminalWorktreeIds.has(workspace.id)
          return (
            <div
              key={workspace.id}
              className={
                isVisible
                  ? 'absolute inset-0'
                  : shouldMeasureHiddenWorktree
                    ? 'absolute inset-0 opacity-0 pointer-events-none'
                    : 'absolute inset-0 hidden'
              }
              aria-hidden={!isVisible}
            >
              {(tabsByWorktree[workspace.id] ?? [])
                .filter((tab) => !isEmbeddedTerminalTab(tab))
                .map((tab) => {
                  const isActiveTerminalTab =
                    isVisible && tab.id === activeTabId && activeTabType === 'terminal'
                  if (!shouldMountBackgroundWorktreeTab(mountTabIds, tab.id)) {
                    // Only startup-held tabs remain visibly deferred; reveal admits other visible tabs in this render.
                    return isActiveTerminalTab ? (
                      <TerminalRestoringPlaceholder key={tab.id} />
                    ) : null
                  }
                  if (shouldColdParkTerminalPanes && !evictionExemptTerminalTabIds.has(tab.id)) {
                    return null
                  }
                  return (
                    <TerminalPane
                      key={`${tab.id}-${tab.generation ?? 0}`}
                      tabId={tab.id}
                      worktreeId={workspace.id}
                      cwd={tab.startupCwd ?? workspace.path}
                      isActive={isActiveTerminalTab}
                      isVisible={isActiveTerminalTab}
                      isWorktreeActive={isVisible}
                      onPtyExit={(ptyId, exitCode) => handlePtyExit(tab.id, ptyId, exitCode)}
                      onCloseTab={(reason) => handleCloseTab(tab.id, reason)}
                    />
                  )
                })}
            </div>
          )
        })}
    </div>
  )
}
