import React, { useEffect, useMemo } from 'react'
import { DndContext, pointerWithin } from '@dnd-kit/core'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useSidebarResize } from '@/hooks/useSidebarResize'
import SidebarHeader from './chrome/SidebarHeader'
import SidebarNav from './chrome/SidebarNav'
import { ScopedWindowSidebarHost } from './chrome/TabWindowSidebarHost'
import { SidebarResizeSeam } from './chrome/SidebarResizeSeam'
export { WORKTREE_SIDEBAR_RESIZE_HANDLE_CLASS_NAME } from './chrome/SidebarResizeSeam'
import {
  isBotWindow,
  isProjectWindow,
  isSingleWorkspaceWindow,
  isTabWindow,
  useCurrentWindowProjectClaim
} from '@/lib/workspace/ownership/window-ownership-client'
import { setSidebarLiveWidth } from './chrome/sidebar-live-width'
import { useSidebarHoverReveal } from './chrome/use-sidebar-hover-reveal'
import { LazySetupScriptPromptCard } from './setup-script-prompts/LazySetupScriptPromptCard'
import { SidebarUpdatePillGate } from './updates/SidebarUpdatePillGate'
import { WorktreeListGate } from './worktree-list/listing/WorktreeListGate'
import WslMovedProjectsSection from '../wsl-move/WslMovedProjectsSection'
import HiddenProjectsSection from './hidden-projects/HiddenProjectsSection'
import SidebarToolbar from './chrome/SidebarToolbar'
import WorkspaceKanbanDrawer from './workspace-board/surface/WorkspaceKanbanDrawer'
import type { VirtualizedScrollAnchor } from '@/lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import { useSidebarProjectDrop } from './project-admission/drop/useSidebarProjectDrop'
import { SidebarProjectDropOverlay } from './project-admission/drop/SidebarProjectDropOverlay'
import { useWorkspaceBoardPanel } from './workspace-board/surface/useWorkspaceBoardPanel'
import { useWorkspaceRevealBodyRedirect } from './worktree-list/navigation/use-workspace-reveal-body-redirect'
import { useSidebarBotsShown } from './worktree-list/navigation/sidebar-keyboard-cycle-state'
import { resolveLeftSidebarStyleVariables } from '@/app-shell/appearance/left-sidebar-appearance'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { LoadingMarker, SidebarLoadingBoundary, SidebarLoadingStatus } from './SidebarLoadingStatus'
import { SidebarActivityBody } from './sidebar-activity-body'
import { LocalGitToolchainScanBanner } from '../repo/toolchain/LocalGitToolchainScanBanner'
import { SeveredTerminalDaemonBanner } from '../maintenance/terminal-daemon/SeveredTerminalDaemonBanner'
import { StalledTerminalDaemonBanner } from '../maintenance/terminal-daemon/StalledTerminalDaemonBanner'
import { WslSidebarAskSlot } from '../wsl-move/WslSidebarAskSlot'
import { SidebarBotsSplit, SidebarProjectsListSlot } from './SidebarBotsSplit'
import { SidebarContentViewport } from './SidebarContentViewport'
import {
  SidebarSectionDragOverlay,
  sidebarSectionDragModifiers,
  useSidebarSectionDragSensors
} from './SidebarSectionDragOverlay'
import { PROJECTS_SECTION_GROUP_KEY } from '../../../../shared/sidebar-list/sections/group-keys'
import { WorktreeCardsIntroNotice } from './workspace-card/template/WorktreeCardsIntroNotice'
import { SidebarModalHost } from './SidebarModalHost'
import { appStoreActions } from '@/store/actions'

const MainSidebarBotsSection = lazyWithPreload(() =>
  import('@/components/bots/SidebarBotsSectionGate').then((module) => ({
    default: module.SidebarBotsSectionGate
  }))
)

const SidebarBotsSection = lazyWithPreload(() =>
  import('@/components/bots/SidebarBotsSection').then((module) => ({
    default: module.SidebarBotsSection
  }))
)

const AgentDashboardSidebarHost = lazyWithPreload(
  () => import('../dashboard/sidebar/AgentDashboardSidebarHost')
)

const MIN_WIDTH = 220
const MAX_WIDTH = 500

type SidebarProps = {
  worktreeScrollOffsetRef: React.MutableRefObject<number>
  worktreeScrollAnchorRef: React.MutableRefObject<VirtualizedScrollAnchor>
}

function Sidebar({
  worktreeScrollOffsetRef,
  worktreeScrollAnchorRef
}: SidebarProps): React.JSX.Element {
  const sidebarOpen = useAppStoreKey('sidebarOpen')
  const sidebarWidth = useAppStoreKey('sidebarWidth')
  const hoverRevealTargetRef = React.useRef<HTMLDivElement | null>(null)
  const hoverReveal = useSidebarHoverReveal({ sidebarOpen, targetRef: hoverRevealTargetRef })
  const sidebarRenderedOpen = sidebarOpen || hoverReveal.state !== 'closed'
  const { setSidebarWidth, setAgentDashboardDrawerOpen, fetchAllWorktrees } = appStoreActions
  const repoCount = useAppStoreKey('repos', (s) => s.length)
  const startupWorktreeRefreshCompleted = useAppStoreKey('startupWorktreeRefreshCompleted')
  const settings = useAppStoreKey('settings')
  const projectScoped = isProjectWindow()
  const projectClaim = useCurrentWindowProjectClaim()
  const botScoped = isBotWindow()
  const tabWindow = isTabWindow()
  const workspaceScoped = isSingleWorkspaceWindow()
  const setScoped = projectScoped || botScoped || workspaceScoped
  const sidebarBody = useAppStoreKey('sidebarBody', (s) =>
    setScoped ? 'workspaces' : (s ?? 'workspaces')
  )
  const showAgentDashboard = !setScoped && settings?.experimentalAgentDashboardPopout === true
  // Manta keeps the Workspace board entry point off; Bots lives in the compact nav button.
  const workspaceBoardAvailable = false

  const agentDashboardDrawerOpen = useAppStoreKey('agentDashboardDrawerOpen')
  const agentReadFilter = useAppStoreKey('agentsReadFilter')
  const agentGroupBy = useAppStoreKey('agentsGroupBy')
  const [agentQuery, setAgentQuery] = React.useState('')
  const [expandedSection, setExpandedSection] = React.useState<'none' | 'sessions' | 'bots'>('none')
  const effectiveSessionsExpanded = !setScoped && expandedSection === 'sessions'
  const effectiveBotsExpanded = !setScoped && expandedSection === 'bots'
  const anySectionExpanded = effectiveSessionsExpanded || effectiveBotsExpanded
  const handleToggleSessionsExpanded = React.useCallback(
    () => setExpandedSection((prev) => (prev === 'sessions' ? 'none' : 'sessions')),
    []
  )
  const handleToggleBotsExpanded = React.useCallback(
    () => setExpandedSection((prev) => (prev === 'bots' ? 'none' : 'bots')),
    []
  )
  const [agentOptionsTarget, setAgentOptionsTarget] = React.useState<HTMLDivElement | null>(null)
  const [collapseTarget, setCollapseTarget] = React.useState<HTMLDivElement | null>(null)
  const [agentBadgeTarget, setAgentBadgeTarget] = React.useState<HTMLSpanElement | null>(null)
  const [agentBadgeTooltipTarget, setAgentBadgeTooltipTarget] =
    React.useState<HTMLSpanElement | null>(null)
  const agentsScrollTopRef = React.useRef(0)
  const statusBarVisible = useAppStoreKey('statusBarVisible')
  const leftSidebarStyle = useMemo(() => resolveLeftSidebarStyleVariables(settings), [settings])
  const { dropOwnerRef, dropHandlers, affordance } = useSidebarProjectDrop()
  const {
    workspaceBoardOpen,
    workspaceBoardRenderedOpen,
    workspaceBoardDragPreviewOpen,
    workspaceBoardMenuOpen,
    toggleWorkspaceBoard,
    handleWorkspaceBoardOpenChange,
    setWorkspaceBoardMenuOpen,
    closeWorkspaceBoard,
    previewWorkspaceBoardFromDrag,
    solidifyWorkspaceBoardFromDrag,
    cancelWorkspaceBoardDragPreview
  } = useWorkspaceBoardPanel()

  const previousRepoCountRef = React.useRef(repoCount)
  useEffect(() => {
    const repoCountChanged = previousRepoCountRef.current !== repoCount
    previousRepoCountRef.current = repoCount
    // Why: App owns the initial all-host scan; partial startup catalogs must not trigger broad scans or stale-state purges.
    if (startupWorktreeRefreshCompleted && repoCountChanged && repoCount > 0) {
      void fetchAllWorktrees()
    }
  }, [repoCount, startupWorktreeRefreshCompleted, fetchAllWorktrees])

  useEffect(() => {
    if (!sidebarOpen && workspaceBoardRenderedOpen) {
      closeWorkspaceBoard()
    }
  }, [closeWorkspaceBoard, sidebarOpen, workspaceBoardRenderedOpen])

  useEffect(() => {
    if (!showAgentDashboard && agentDashboardDrawerOpen) {
      setAgentDashboardDrawerOpen(false)
    }
  }, [agentDashboardDrawerOpen, setAgentDashboardDrawerOpen, showAgentDashboard])

  const { containerRef, onResizeStart } = useSidebarResize<HTMLDivElement>({
    isOpen: sidebarRenderedOpen,
    width: sidebarWidth,
    minWidth: MIN_WIDTH,
    maxWidth: MAX_WIDTH,
    deltaSign: 1,
    setWidth: setSidebarWidth,
    onDraftWidthChange: setSidebarLiveWidth
  })

  const drawerCoversSeam =
    workspaceBoardRenderedOpen || (showAgentDashboard && agentDashboardDrawerOpen)

  useWorkspaceRevealBodyRedirect(sidebarOpen && sidebarBody === 'agents')
  const projectsFirst = useAppStoreKey('sidebarProjectsFirst')
  const sidebarSectionDragSensors = useSidebarSectionDragSensors()
  const botsShown = useSidebarBotsShown(setScoped)
  // Projects folds only when Bots is shown, so turning bots off always brings the list back.
  const projectsCollapsed = useAppStoreKey(
    'collapsedGroups',
    (collapsedGroups) => botsShown && collapsedGroups.has(PROJECTS_SECTION_GROUP_KEY)
  )
  const effectiveProjectsCollapsed = projectsCollapsed && !effectiveSessionsExpanded
  const sidebarRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node
      hoverRevealTargetRef.current = node
      dropOwnerRef(!setScoped && sidebarRenderedOpen ? node : null)
    },
    [containerRef, dropOwnerRef, hoverRevealTargetRef, setScoped, sidebarRenderedOpen]
  )

  const botsSection =
    !effectiveSessionsExpanded &&
    botsShown &&
    (sidebarRenderedOpen || MainSidebarBotsSection.isLoaded()) ? (
      <SidebarBotsSplit
        key="bots"
        projectsCollapsed={effectiveProjectsCollapsed}
        projectsFirst={projectsFirst}
        expanded={effectiveBotsExpanded}
      >
        <SidebarLoadingBoundary section="bots">
          <MainSidebarBotsSection.WithFallback
            recoveryEnabled={sidebarRenderedOpen}
            sidebarOpen={sidebarRenderedOpen}
            fallback={<LoadingMarker active={sidebarRenderedOpen} />}
            onOpenBot={closeWorkspaceBoard}
            reorderable={!effectiveBotsExpanded}
            botsExpanded={effectiveBotsExpanded}
            onToggleBotsExpanded={setScoped ? undefined : handleToggleBotsExpanded}
          />
        </SidebarLoadingBoundary>
      </SidebarBotsSplit>
    ) : null
  const projectsSection = effectiveBotsExpanded ? null : (
    <React.Fragment key="projects">
      <SidebarHeader
        activityBadgeTarget={setAgentBadgeTarget}
        activityTooltipTarget={setAgentBadgeTooltipTarget}
        onWorkspaceBoardMenuOpenChange={setWorkspaceBoardMenuOpen}
        activityOptionsTarget={setAgentOptionsTarget}
        collapsible={botsShown && !effectiveSessionsExpanded}
        reorderable={botsShown && !effectiveSessionsExpanded}
        flushTop={effectiveSessionsExpanded}
        projectsCollapseTarget={setCollapseTarget}
        projectScoped={projectScoped}
        sessionsExpanded={effectiveSessionsExpanded}
        onToggleSessionsExpanded={setScoped ? undefined : handleToggleSessionsExpanded}
      />
      {!isPairedWebClientWindow() && (
        <>
          <SeveredTerminalDaemonBanner />
          <StalledTerminalDaemonBanner />
        </>
      )}
      {projectScoped ? null : (
        <SidebarActivityBody
          active={sidebarBody === 'agents'}
          readFilter={agentReadFilter}
          setReadFilter={appStoreActions.setAgentsReadFilter}
          groupBy={agentGroupBy}
          setGroupBy={appStoreActions.setAgentsGroupBy}
          query={agentQuery}
          setQuery={setAgentQuery}
          optionsTarget={agentOptionsTarget}
          badgeTarget={agentBadgeTarget}
          badgeTooltipTarget={agentBadgeTooltipTarget}
          scrollTopRef={agentsScrollTopRef}
        />
      )}
      {sidebarBody !== 'agents' && (
        <>
          {effectiveProjectsCollapsed ? null : (
            <>
              <LocalGitToolchainScanBanner />
              <WslSidebarAskSlot />
              <WorktreeCardsIntroNotice />
            </>
          )}
          <SidebarProjectsListSlot
            botsShown={botsShown && !effectiveSessionsExpanded}
            collapsed={effectiveProjectsCollapsed}
          >
            <WorktreeListGate
              visible={sidebarRenderedOpen && !effectiveProjectsCollapsed}
              scrollOffsetRef={worktreeScrollOffsetRef}
              scrollAnchorRef={worktreeScrollAnchorRef}
              workspaceBoardOpen={workspaceBoardOpen}
              onWorktreeCardClick={closeWorkspaceBoard}
              // Omitted callbacks fall back to the no-op that turns the drag-to-board preview off.
              {...(workspaceBoardAvailable
                ? {
                    onWorkspaceBoardDragPreviewStart: previewWorkspaceBoardFromDrag,
                    onWorkspaceBoardDragPreviewCommit: solidifyWorkspaceBoardFromDrag,
                    onWorkspaceBoardDragPreviewCancel: cancelWorkspaceBoardDragPreview
                  }
                : {})}
              projectsCollapseTarget={collapseTarget}
            />
          </SidebarProjectsListSlot>
          {effectiveProjectsCollapsed || projectScoped ? null : <WslMovedProjectsSection />}
          {effectiveProjectsCollapsed || projectScoped ? null : <HiddenProjectsSection />}
        </>
      )}
    </React.Fragment>
  )
  const sections = projectsFirst ? [projectsSection, botsSection] : [botsSection, projectsSection]

  return (
    <TooltipProvider>
      {/* Why: the handle lives outside the clipped sidebar so its outer half isn't cut off. */}
      <div className="relative flex min-h-0 flex-shrink-0 scrollbar-sleek-parent">
        <div
          ref={sidebarRef}
          data-sidebar-content-shell=""
          data-sidebar-sessions-expanded={effectiveSessionsExpanded ? 'true' : undefined}
          data-sidebar-bots-expanded={effectiveBotsExpanded ? 'true' : undefined}
          data-sidebar-tinted={leftSidebarStyle ? '' : undefined}
          data-sidebar-hover-reveal={
            !sidebarOpen && hoverReveal.state !== 'closed' ? hoverReveal.state : undefined
          }
          className="relative min-h-0 flex-shrink-0 bg-worktree-sidebar flex flex-col overflow-hidden"
          style={leftSidebarStyle}
          {...(setScoped ? {} : dropHandlers)}
          onMouseEnter={() => {
            if (!sidebarOpen) {
              hoverReveal.open()
            }
          }}
          onMouseLeave={() => {
            if (!sidebarOpen) {
              hoverReveal.scheduleClose()
            }
          }}
        >
          {sidebarRenderedOpen && (
            <>
              <DndContext
                sensors={sidebarSectionDragSensors}
                modifiers={sidebarSectionDragModifiers}
                collisionDetection={pointerWithin}
                onDragEnd={({ active, over }) => {
                  if (botsShown && over && active.id !== over.id) {
                    appStoreActions.setSidebarProjectsFirst(!projectsFirst)
                  }
                }}
              >
                <SidebarContentViewport>
                  {botScoped ? (
                    <SidebarBotsSection.WithFallback
                      fallback={<SidebarLoadingStatus section="bots" />}
                      onOpenBot={closeWorkspaceBoard}
                      windowScoped
                    />
                  ) : workspaceScoped || projectScoped ? (
                    <ScopedWindowSidebarHost
                      visible={sidebarRenderedOpen}
                      isTab={tabWindow}
                      projectRepoId={projectClaim?.repoId}
                      onOpenBot={closeWorkspaceBoard}
                      worktreeScrollOffsetRef={worktreeScrollOffsetRef}
                      worktreeScrollAnchorRef={worktreeScrollAnchorRef}
                      workspaceBoardOpen={workspaceBoardOpen}
                      onWorktreeCardClick={closeWorkspaceBoard}
                      onWorkspaceBoardMenuOpenChange={setWorkspaceBoardMenuOpen}
                      onWorkspaceBoardDragPreviewStart={previewWorkspaceBoardFromDrag}
                      onWorkspaceBoardDragPreviewCommit={solidifyWorkspaceBoardFromDrag}
                      onWorkspaceBoardDragPreviewCancel={cancelWorkspaceBoardDragPreview}
                      projectsCollapseTarget={collapseTarget}
                      onProjectsCollapseTargetChange={setCollapseTarget}
                    />
                  ) : (
                    <>
                      {anySectionExpanded ? null : <SidebarNav projectScoped={false} />}
                      {sections}
                    </>
                  )}
                </SidebarContentViewport>
                <SidebarSectionDragOverlay sidebarStyle={leftSidebarStyle} />
              </DndContext>

              {/* Popped-out windows omit setup prompts, update pills, and the bottom settings/footer bar. */}
              {setScoped || anySectionExpanded ? null : (
                <div className="relative mt-auto shrink-0">
                  <LazySetupScriptPromptCard />
                  <SidebarUpdatePillGate />

                  <SidebarToolbar
                    workspaceBoardAvailable={workspaceBoardAvailable}
                    workspaceBoardOpen={workspaceBoardOpen}
                    workspaceBoardDragPreviewOpen={workspaceBoardDragPreviewOpen}
                    onWorkspaceBoardToggle={toggleWorkspaceBoard}
                    projectScoped={false}
                  />
                </div>
              )}
            </>
          )}

          {!setScoped && sidebarRenderedOpen && affordance.visible ? (
            <SidebarProjectDropOverlay affordance={affordance} />
          ) : null}
        </div>

        {sidebarOpen && (
          <SidebarResizeSeam drawerCoversSeam={drawerCoversSeam} onResizeStart={onResizeStart} />
        )}
      </div>

      <SidebarModalHost />
      {!setScoped && sidebarOpen ? (
        <WorkspaceKanbanDrawer
          leftSidebarStyle={leftSidebarStyle}
          open={workspaceBoardRenderedOpen}
          statusBarVisible={statusBarVisible}
          dragPreview={workspaceBoardDragPreviewOpen}
          preserveOpenForMenu={workspaceBoardMenuOpen}
          onOpenChange={handleWorkspaceBoardOpenChange}
          onMenuOpenChange={setWorkspaceBoardMenuOpen}
        />
      ) : null}
      {showAgentDashboard ? (
        <AgentDashboardSidebarHost.WithFallback
          fallback={null}
          sidebarOpen={sidebarOpen}
          workspaceBoardOpen={workspaceBoardOpen}
          closeWorkspaceBoard={closeWorkspaceBoard}
          leftSidebarStyle={leftSidebarStyle}
          statusBarVisible={statusBarVisible}
        />
      ) : null}
    </TooltipProvider>
  )
}

export default React.memo(Sidebar)
