import { artifactsPageEnabled, automationsPageEnabled } from '@/lib/page-availability'
import { memo, Suspense, useCallback, useRef } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { usePluginViewCaptureStore } from '@/store/plugins/capture/plugin-view-capture'
import { pendingCreationOpensNativeChat } from '@/lib/workspace/creation/pending-worktree-creation'
import { withTerminalWebglPrime } from '@/lib/pane-manager/terminal-rendering/terminal-webgl-chunk-prime'
import Sidebar from '../components/sidebar/index'
import { RecoverableRenderErrorBoundary } from '../components/error-boundaries/RecoverableRenderErrorBoundary'
import { FloatingTerminalToggleButton } from '../components/floating-terminal/trigger/FloatingTerminalToggleButton'
import { TerminalWorkbenchContainer } from '../components/terminal/workbench/TerminalWorkbenchContainer'
import type { VirtualizedScrollAnchor } from '../lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import { BotDialogMounts, SharedBotPendingPageHost } from './AppWorkspaceShellLazyHosts'
import { TitlebarLeftControls } from './chrome/TitlebarLeftControls'
import { AppShellLeftColumn } from './chrome/AppShellLeftColumn'
import { WindowDragStrip } from './chrome/WindowDragStrip'
import type { AppChromeLayout } from './chrome/use-app-chrome-layout'
import type { FloatingWorkspacePanelState } from '../components/floating-terminal/workspace/use-floating-workspace-panel'

// Skips the shell render each workspace switch causes; its props only change on toggle.
const MemoFloatingTerminalToggleButton = memo(FloatingTerminalToggleButton)

const Landing = lazy(() => import('../components/onboarding/landing/Landing'))
const WorktreeCreationPanel = lazy(
  () => import('../components/worktree-creation/WorktreeCreationPanel')
)
const PendingNativeChatCreation = lazy(
  () => import('../components/worktree-creation/PendingNativeChatCreation')
)
const TaskPage = lazy(() => import('../components/task-page/TaskPage'))
const AutomationsPage = automationsPageEnabled
  ? lazy(() => import('../components/automations/AutomationsPage'))
  : null
const ActivityPrototypePage = lazy(() => import('../components/activity/ActivityPrototypePage'))
const Settings = lazy(() => import('../components/settings/Settings'))
const SkillsPage = lazy(() => import('../components/skills/SkillsPage'))
const ArtifactsPage = artifactsPageEnabled
  ? lazy(() => import('../components/artifacts/ArtifactsPage'))
  : null
const WorkspaceSpacePage = lazy(() => import('../components/workspace-space/WorkspaceSpacePage'))
const MobilePage = lazy(() => import('../components/mobile/MobilePage'))
const PluginsPage = lazy(() => import('../components/plugins/PluginsPage'))
const NewSessionView = lazy(() => import('../components/new-session/NewSessionView'))
const Terminal = lazy(
  withTerminalWebglPrime(() => import('../components/terminal/workbench/Terminal'))
)

type WorktreeSidebarScrollRefs = {
  scrollOffsetRef: React.MutableRefObject<number>
  scrollAnchorRef: React.MutableRefObject<VirtualizedScrollAnchor>
}

function WorktreeSidebar({
  layout,
  scrollRefs
}: {
  layout: AppChromeLayout
  scrollRefs: WorktreeSidebarScrollRefs
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <RecoverableRenderErrorBoundary
      boundaryId="sidebar.worktrees"
      surface="sidebar"
      resetKey={layout.activeView}
      title={t('auto.App.1468601e7b', 'The workspace list hit an error.')}
      description={
        layout.leftTitlebarChromeLayout.shouldMount
          ? t(
              'auto.App.bdc71dddc9',
              'The active workspace remains open. Retry the list or switch views.'
            )
          : t(
              'auto.App.cba0fafda5',
              'The active page remains open. Retry the list or switch views.'
            )
      }
    >
      <Sidebar
        worktreeScrollOffsetRef={scrollRefs.scrollOffsetRef}
        worktreeScrollAnchorRef={scrollRefs.scrollAnchorRef}
      />
    </RecoverableRenderErrorBoundary>
  )
}

// A chat-bound creation shows the chat itself, usable before its worktree exists.
function PendingCreationSurface(props: {
  creationId: string
  reserveCollapsedSidebarHeaderSpace: boolean
}): React.JSX.Element {
  const opensChat = useAppStoreKey('pendingWorktreeCreations', (pendingWorktreeCreations) => {
    const entry = pendingWorktreeCreations[props.creationId]
    return entry ? pendingCreationOpensNativeChat(entry) : false
  })
  return opensChat ? <PendingNativeChatCreation {...props} /> : <WorktreeCreationPanel {...props} />
}

function ActivePage({ layout }: { layout: AppChromeLayout }): React.JSX.Element {
  const { activeView, hasActiveWorktree, activePendingCreationId, creationLayoutActive } = layout
  return (
    <>
      {activeView === 'settings' ? <Settings /> : null}
      {activeView === 'skills' ? <SkillsPage /> : null}
      {activeView === 'artifacts' && ArtifactsPage ? <ArtifactsPage /> : null}
      {activeView === 'tasks' ? <TaskPage /> : null}
      {activeView === 'automations' && AutomationsPage ? <AutomationsPage /> : null}
      {activeView === 'activity' ? <ActivityPrototypePage /> : null}
      {activeView === 'space' ? <WorkspaceSpacePage /> : null}
      {activeView === 'mobile' ? <MobilePage /> : null}
      {activeView === 'plugins' ? <PluginsPage /> : null}
      {activeView === 'new-session' ? (
        <NewSessionView
          reserveCollapsedSidebarHeaderSpace={layout.leftTitlebarChromeLayout.isFloating}
        />
      ) : null}
      <BotDialogMounts />
      {activeView === 'terminal' && creationLayoutActive && activePendingCreationId ? (
        <PendingCreationSurface
          creationId={activePendingCreationId}
          reserveCollapsedSidebarHeaderSpace={layout.leftTitlebarChromeLayout.isFloating}
        />
      ) : null}
      {activeView === 'terminal' &&
      !hasActiveWorktree &&
      !creationLayoutActive &&
      !layout.workspaceWindowMode &&
      !layout.botWindowMode ? (
        <Landing />
      ) : null}
    </>
  )
}

export function AppWorkspaceShell(props: {
  layout: AppChromeLayout
  floatingWorkspace: FloatingWorkspacePanelState
}): React.JSX.Element {
  const t = useTranslate()
  const { layout, floatingWorkspace } = props
  const titlebarLeftControls = <TitlebarLeftControls layout={layout} />
  const pageColumnRef = useRef<HTMLDivElement | null>(null)
  // Keep scroll memory above sidebar view remounts to preserve list position.
  const scrollOffsetRef = useRef(0)
  const scrollAnchorRef = useRef<VirtualizedScrollAnchor>(null)
  const sidebarScrollRefs = { scrollOffsetRef, scrollAnchorRef }
  const { setOpenWithFocus } = floatingWorkspace
  // `orca plugin shot` captures the right sidebar, which the parked launcher floats over.
  const capturingPluginShot = usePluginViewCaptureStore((s) => s.capturing)
  const toggleFloatingWorkspace = useCallback(
    () => setOpenWithFocus((open) => !open),
    [setOpenWithFocus]
  )

  // Without an open sidebar, inset the card's left edge so its rounded corners stay framed.
  const insetCardLeft =
    !(layout.showSidebar && layout.sidebarOpen) && layout.activeView !== 'settings'
  return (
    // Avoid active-worktree reset keys that remount whole surfaces during wake.
    <RecoverableRenderErrorBoundary
      boundaryId="app.workspace-shell"
      surface="workspace-shell"
      resetKey={layout.activeView}
      title={t('auto.App.df1d56bf87', 'The workspace shell hit an error.')}
      description={t(
        'auto.App.8504ddf267',
        'The app is still running. Retry the shell or use the menu to report the crash details.'
      )}
    >
      <div
        className="app-shell-frame flex flex-row flex-1 min-h-0 overflow-hidden"
        data-shell-card=""
        data-shell-workspace-flat={
          layout.terminalWorkbenchVisible || layout.activeView !== 'terminal' ? '' : undefined
        }
        data-shell-card-no-status-bar={layout.statusBarShown === false ? '' : undefined}
        data-workspace-window={layout.workspaceWindowMode ? '' : undefined}
        data-bot-window={layout.botWindowMode ? '' : undefined}
      >
        <WindowDragStrip />
        {/* Keep the non-workspace titlebar from spanning the right sidebar. */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          <div className="flex flex-row flex-1 min-h-0 overflow-hidden">
            <AppShellLeftColumn
              layout={layout}
              titlebarLeftControls={titlebarLeftControls}
              list={<WorktreeSidebar layout={layout} scrollRefs={sidebarScrollRefs} />}
            />
            <div
              className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden"
              data-workspace-shell-content=""
              data-shell-card-inset-left={insetCardLeft ? '' : undefined}
              data-shell-card-settings={layout.activeView === 'settings' ? '' : undefined}
              data-shell-card-page={layout.terminalWorkbenchVisible ? undefined : ''}
            >
              {/* Why: overflow-clip (not hidden) so focus or scrollIntoView can't scroll the frame and expose a strip below the page. */}
              <div className="relative flex flex-1 min-w-0 min-h-0 overflow-clip">
                <div
                  ref={pageColumnRef}
                  data-app-page-column=""
                  // Isolate non-workspace pages so sticky headers stay below sidebar handles and floating panels.
                  className={
                    layout.terminalWorkbenchVisible
                      ? 'relative flex flex-1 min-w-0 min-h-0 flex-col'
                      : 'relative isolate flex flex-1 min-w-0 min-h-0 flex-col'
                  }
                >
                  {layout.shouldMountTerminalWorkbench ? (
                    <TerminalWorkbenchContainer isVisible={layout.terminalWorkbenchVisible}>
                      <Suspense fallback={null}>
                        <RecoverableRenderErrorBoundary
                          boundaryId="terminal.workbench"
                          surface="terminal-workbench"
                          resetKey="terminal"
                          title={t('auto.App.5a9519aef0', 'The workspace workbench hit an error.')}
                          description={t(
                            'auto.App.98d4ea2823',
                            'Terminal, browser, or editor rendering failed in this workspace. Retry to remount it.'
                          )}
                        >
                          <Terminal />
                        </RecoverableRenderErrorBoundary>
                      </Suspense>
                    </TerminalWorkbenchContainer>
                  ) : null}
                  <Suspense fallback={null}>
                    <RecoverableRenderErrorBoundary
                      boundaryId={`page.${layout.activeView}`}
                      surface="page"
                      resetKey={layout.activeView}
                      title={t('auto.App.b7a714db1e', 'This page hit an error.')}
                      description={t(
                        'auto.App.03a14f6b5b',
                        'Retry the page or navigate to another Orca surface.'
                      )}
                    >
                      <ActivePage layout={layout} />
                    </RecoverableRenderErrorBoundary>
                  </Suspense>
                  <SharedBotPendingPageHost />
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Why: outside the content column so the parked launcher stays above the right sidebar too; hide while Settings is shown (unless open) so it never covers Settings switches. */}
        {floatingWorkspace.showToggleButton &&
        !capturingPluginShot &&
        (layout.activeView !== 'settings' || floatingWorkspace.open) ? (
          <MemoFloatingTerminalToggleButton
            open={floatingWorkspace.open}
            onToggle={toggleFloatingWorkspace}
          />
        ) : null}
      </div>
    </RecoverableRenderErrorBoundary>
  )
}
