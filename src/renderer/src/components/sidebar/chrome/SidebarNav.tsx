import React from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import {
  SquaresFour as Blocks,
  BookOpen,
  Clock,
  Files,
  Plus,
  MagnifyingGlass as Search
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useEffectiveLaunchSurface } from '@/components/new-session/launch-surface-hooks'
import { cn } from '@/lib/class-names'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Button } from '@/components/ui/button'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'
import { WorktreeJumpPalette } from '@/components/worktree-jump/worktree-jump-palette-preload'
import { useTranslate } from '@/i18n/use-translate'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { openWorkspaceCreationComposerWithTourHandoff } from '../../contextual-tours/workspace-creation-tour-handoff'
import { SidebarMobileNavButton } from './SidebarMobileNavButton'
import { SidebarMoreNavButton } from './SidebarMoreNavButton'
import { useCurrentWindowProjectClaim } from '@/lib/workspace/ownership/window-ownership-client'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { formatKeybinding } from '../../../../../shared/keybindings/formatting'
import { findProjectWindowRepo } from '@/lib/workspace/creation/project-window-create-target'
import { appStoreActions } from '@/store/actions'
import { SidebarTerminalSessionLauncher } from './SidebarTerminalSessionLauncher'

export function shouldShowMobileButton(
  settings: Partial<Pick<GlobalSettings, 'showMobileButton'>> | null | undefined
): boolean {
  // Default-off: existing profiles without a choice were migrated to an explicit true on load.
  return settings?.showMobileButton === true
}

export function shouldShowPluginsButton(
  settings: Partial<Pick<GlobalSettings, 'showPluginsButton'>> | null | undefined,
  webClient = isWebClientLocation()
): boolean {
  return settings?.showPluginsButton === true && !webClient
}

export function shouldShowAutomationsButton(
  settings: Partial<Pick<GlobalSettings, 'showAutomationsButton'>> | null | undefined
): boolean {
  return settings?.showAutomationsButton !== false
}

export function shouldShowArtifactsButton(
  settings: Partial<Pick<GlobalSettings, 'showArtifactsButton'>> | null | undefined
): boolean {
  return settings?.showArtifactsButton === true
}

export function shouldShowSkillsButton(
  settings: Partial<Pick<GlobalSettings, 'showSkillsButton'>> | null | undefined
): boolean {
  return settings?.showSkillsButton === true
}

export function shouldShowAgentDashboardButton(
  settings: Partial<Pick<GlobalSettings, 'experimentalAgentDashboardPopout'>> | null | undefined
): boolean {
  return settings?.experimentalAgentDashboardPopout === true
}

const AgentDashboardSidebarEntry = lazyWithRetry(
  () => import('../../dashboard/sidebar/AgentDashboardSidebarEntry')
)
const LazySidebarTaskNavButton = lazyWithRetry(
  () =>
    import('./SidebarTaskNavButton').then((module) => ({
      default: module.SidebarTaskNavButton
    })),
  { reloadKey: 'sidebar-task-nav-button' }
)

/** Prototype-style trailing chord hint: `⌘N` on macOS, `Ctrl+N` elsewhere. */
function shortcutHintText(binding: string): string {
  const platform = getRendererAppPlatform()
  return formatKeybinding(binding, platform).join(platform === 'darwin' ? '' : '+')
}

function NavShortcutHint({ binding, active }: { binding: string; active?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'shrink-0 font-mono text-[11px] text-muted-foreground transition-opacity',
        active
          ? 'opacity-100'
          : 'opacity-0 group-hover/nav-row:opacity-100 group-focus-within/nav-row:opacity-100'
      )}
    >
      {shortcutHintText(binding)}
    </span>
  )
}

const SidebarNav = React.memo(function SidebarNav({
  projectScoped = false,
  newSessionOnly = false
}: {
  projectScoped?: boolean
  newSessionOnly?: boolean
}) {
  const t = useTranslate()
  const pluginsAvailable = !isWebClientLocation()
  // Subscribe across this memo boundary; translate still handles pseudo-localization.
  useTranslation()
  const projectClaim = useCurrentWindowProjectClaim()
  const repos = useAppStoreKey('repos')
  const projectName = React.useMemo(() => {
    if (!projectScoped || !projectClaim) {
      return null
    }
    return findProjectWindowRepo(repos, projectClaim)?.displayName ?? projectClaim.repoId
  }, [projectClaim, projectScoped, repos])
  const openAutomationsPage = appStoreActions.openAutomationsPage
  const openArtifactsPage = appStoreActions.openArtifactsPage
  const openSkillsPage = appStoreActions.openSkillsPage
  const openPluginsPage = appStoreActions.openPluginsPage
  const openModal = appStoreActions.openModal
  const updateSettings = appStoreActions.updateSettings
  const activeView = useAppStoreKey('activeView')
  const showAgentDashboardButton = useAppStoreKey('settings', (settings) =>
    shouldShowAgentDashboardButton(settings)
  )
  const showTasksButton = useAppStoreKey(
    'settings',
    (settings) => settings?.showTasksButton !== false
  )
  const showAutomationsButton = useAppStoreKey('settings', (settings) =>
    shouldShowAutomationsButton(settings)
  )
  const showMobileButton = useAppStoreKey('settings', (settings) =>
    shouldShowMobileButton(settings)
  )
  const showArtifactsButton = useAppStoreKey('settings', (settings) =>
    shouldShowArtifactsButton(settings)
  )
  const showSkillsButton = useAppStoreKey('settings', (settings) =>
    shouldShowSkillsButton(settings)
  )
  const showPluginsButton = useAppStoreKey('settings', (settings) =>
    shouldShowPluginsButton(settings)
  )
  const newSessionActive = activeView === 'new-session'
  const agentSurface = useEffectiveLaunchSurface()
  const automationsActive = activeView === 'automations'
  const mobileActive = activeView === 'mobile'
  const artifactsActive = activeView === 'artifacts'
  const skillsActive = activeView === 'skills'
  const pluginsActive = activeView === 'plugins'
  // The badge's paired-device lookup runs only while the list shows the Mobile row.
  const hideAutomationsButton = React.useCallback(() => {
    void updateSettings({ showAutomationsButton: false })
  }, [updateSettings])
  const hideArtifactsButton = React.useCallback(() => {
    void updateSettings({ showArtifactsButton: false })
  }, [updateSettings])
  const hideSkillsButton = React.useCallback(() => {
    void updateSettings({ showSkillsButton: false })
  }, [updateSettings])
  const hidePluginsButton = React.useCallback(() => {
    void updateSettings({ showPluginsButton: false })
  }, [updateSettings])

  return (
    <div
      className="flex flex-col gap-0.5 px-2.5 pt-2.5 pb-1.5"
      data-contextual-tour-target="sidebar-navigation"
    >
      <div className={cn('relative', !newSessionOnly && 'mb-1')}>
        {/* oxlint-disable-next-line manta/shared-controls -- sidebar nav rows are composite rows (icon, label, absolute trailing hover controls) using the sidebarNavigation row chrome, not shared button treatments. */}
        <button
          type="button"
          aria-current={newSessionActive ? 'page' : undefined}
          data-contextual-tour-target="workspace-create-control"
          onClick={openWorkspaceCreationComposerWithTourHandoff}
          className={cn(sidebarNavigation({ active: newSessionActive }), 'group/nav-row pr-9')}
        >
          <Plus
            className={cn(
              'size-4 shrink-0',
              !newSessionActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
            )}
          />
          <span className="flex-1 truncate">
            {agentSurface === 'terminal'
              ? t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
              : t('sidebar.projectSessions.newChatSession', 'New chat session')}
          </span>
          <NavShortcutHint binding="Mod+N" active={newSessionActive} />
        </button>
        <SidebarTerminalSessionLauncher />
      </div>
      {newSessionOnly ? null : (
        <>
          <Button
            type="button"
            variant="hit-zone"
            size="inlineInherit"
            onClick={() => openModal('worktree-palette')}
            onPointerEnter={WorktreeJumpPalette.preload}
            onFocus={WorktreeJumpPalette.preload}
            aria-label={
              projectName
                ? t('sidebar.projectWindow.searchProject', 'Search {{project}}', {
                    project: projectName
                  })
                : t(
                    'sidebar.projectSessions.searchSessionsAndProjects',
                    'Search sessions and projects…'
                  )
            }
            className="w-full"
          >
            <span className={cn(sidebarNavigation({ active: false }), 'group/nav-row')}>
              <Search className={cn('size-4 shrink-0', SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)} />
              <span className="flex-1 truncate">
                {projectName
                  ? t('sidebar.projectWindow.searchProject', 'Search {{project}}', {
                      project: projectName
                    })
                  : t('auto.components.sidebar.SidebarNav.80611a8b10', 'Search')}
              </span>
              <NavShortcutHint binding="Mod+K" />
            </span>
          </Button>
          {projectScoped ? null : (
            <>
              <React.Suspense fallback={null}>
                <LazySidebarTaskNavButton />
              </React.Suspense>
              {showArtifactsButton ? (
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <button
                      type="button"
                      onClick={openArtifactsPage}
                      aria-current={artifactsActive ? 'page' : undefined}
                      className={sidebarNavigation({ active: artifactsActive })}
                    >
                      <Files
                        className={cn(
                          'size-4 shrink-0',
                          !artifactsActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                        )}
                      />
                      <span className="flex-1">
                        {t('auto.components.sidebar.SidebarNav.artifacts', 'Artifacts')}
                      </span>
                    </button>
                  </ContextMenuTrigger>
                  <HideSidebarMenu onHide={hideArtifactsButton} />
                </ContextMenu>
              ) : null}
              {showSkillsButton ? (
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <button
                      type="button"
                      onClick={openSkillsPage}
                      aria-current={skillsActive ? 'page' : undefined}
                      className={sidebarNavigation({ active: skillsActive })}
                    >
                      <BookOpen
                        className={cn(
                          'size-4 shrink-0',
                          !skillsActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                        )}
                      />
                      <span className="flex-1">
                        {t('auto.components.sidebar.SidebarNav.skills', 'Skills & Plugins')}
                      </span>
                    </button>
                  </ContextMenuTrigger>
                  <HideSidebarMenu onHide={hideSkillsButton} />
                </ContextMenu>
              ) : null}
              {showPluginsButton ? (
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <button
                      type="button"
                      onClick={openPluginsPage}
                      aria-current={pluginsActive ? 'page' : undefined}
                      className={sidebarNavigation({ active: pluginsActive })}
                    >
                      <Blocks
                        className={cn(
                          'size-4 shrink-0',
                          !pluginsActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                        )}
                      />
                      <span className="flex-1">
                        {t('auto.components.sidebar.SidebarNav.extensions', 'Extensions')}
                      </span>
                    </button>
                  </ContextMenuTrigger>
                  <HideSidebarMenu onHide={hidePluginsButton} />
                </ContextMenu>
              ) : null}
              {showAutomationsButton ? (
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <button
                      type="button"
                      onClick={openAutomationsPage}
                      aria-current={automationsActive ? 'page' : undefined}
                      className={sidebarNavigation({ active: automationsActive })}
                    >
                      <Clock
                        className={cn(
                          'size-4 shrink-0',
                          !automationsActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                        )}
                      />
                      <span className="flex-1">
                        {t('auto.components.sidebar.SidebarNav.f323383e9a', 'Automations')}
                      </span>
                    </button>
                  </ContextMenuTrigger>
                  <HideSidebarMenu onHide={hideAutomationsButton} />
                </ContextMenu>
              ) : null}
              {showAgentDashboardButton ? (
                <React.Suspense fallback={null}>
                  <AgentDashboardSidebarEntry />
                </React.Suspense>
              ) : null}
              {showMobileButton ? <SidebarMobileNavButton active={mobileActive} /> : null}
              <SidebarMoreNavButton
                pluginsAvailable={pluginsAvailable}
                showTasksButton={showTasksButton}
                showArtifactsButton={showArtifactsButton}
                showSkillsButton={showSkillsButton}
                showPluginsButton={showPluginsButton}
                showAutomationsButton={showAutomationsButton}
                showMobileButton={showMobileButton}
              />
            </>
          )}
        </>
      )}
    </div>
  )
})

export default SidebarNav
