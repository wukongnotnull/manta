import React from 'react'
import { sidebarNavigation } from '@/components/ui/sidebar-navigation'
import { Blocks, BookOpen, CalendarClock, Files, Plus, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu'
import { Button } from '@/components/ui/button'
import { SetupGuideSidebarEntry } from '../../setup-guide/SetupGuideSidebarEntry'
import { HideSidebarMenu, SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from './sidebar-nav-controls'
import { WorktreeJumpPalette } from '@/components/worktree-jump/worktree-jump-palette-preload'
import { useTranslate } from '@/i18n/use-translate'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { useBotsEnabled } from '@/lib/bot-catalog'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { selectAppRailVisible } from '../../app-rail/app-rail-layout'
import { shouldShowPluginsRailPage } from '../../app-rail/plugins-rail-page-visibility'
import { openWorkspaceCreationComposerWithTourHandoff } from '../../contextual-tours/workspace-creation-tour-handoff'
import { SidebarBotsDialog, SidebarBotsNavButton } from './SidebarBotsNavButton'
import { SidebarMobileNavButton } from './SidebarMobileNavButton'
import { SidebarMoreNavButton } from './SidebarMoreNavButton'
import { useCurrentWindowProjectClaim } from '@/lib/workspace/ownership/window-ownership-client'
import { findProjectWindowRepo } from '@/lib/workspace/creation/project-window-create-target'
import { appStoreActions } from '@/store/actions'

export function shouldShowMobileButton(
  settings: Partial<Pick<GlobalSettings, 'showMobileButton'>> | null | undefined
): boolean {
  // Default-off: existing profiles without a choice were migrated to an explicit true on load.
  return settings?.showMobileButton === true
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

export function shouldShowBotsButton(
  settings: Partial<Pick<GlobalSettings, 'showBotsButton'>> | null | undefined
): boolean {
  return settings?.showBotsButton !== false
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

const SidebarNav = React.memo(function SidebarNav({
  projectScoped = false
}: {
  projectScoped?: boolean
}) {
  const t = useTranslate()
  const botsEnabled = useBotsEnabled()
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
  const worktreePaletteShortcutCombos = useShortcutKeyComboDetails('worktree.palette')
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
    shouldShowPluginsRailPage(settings)
  )
  const showBotsButton = useAppStoreKey('settings', (settings) => shouldShowBotsButton(settings))
  const [botsDialogOpen, setBotsDialogOpen] = React.useState(false)
  const automationsActive = activeView === 'automations'
  // With the experimental rail on, Tasks, Automations, Artifacts, Skills and Orca Mobile live on the rail instead.
  const appRailVisible = useAppStore(selectAppRailVisible)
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
  const hideBotsButton = React.useCallback(() => {
    void updateSettings({ showBotsButton: false })
  }, [updateSettings])

  return (
    <div
      className="flex flex-col gap-1 px-2.5 pt-2.5 pb-1.5"
      data-contextual-tour-target="sidebar-navigation"
    >
      <Button
        type="button"
        variant="default"
        size="sm"
        data-contextual-tour-target="workspace-create-control"
        onClick={openWorkspaceCreationComposerWithTourHandoff}
        className="mb-1 w-full justify-start"
      >
        <Plus className="size-4 shrink-0" strokeWidth={2.25} />
        <span className="truncate">{t('sidebar.projectSessions.newSession', 'New session')}</span>
      </Button>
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
        className="group w-full"
      >
        <span className="flex w-full items-center gap-2 rounded-lg border border-worktree-sidebar-border bg-field px-2.5 py-1.5 text-left text-footnote text-muted-foreground shadow-xs transition-colors hover:border-input hover:text-foreground">
          <Search
            className={`size-4 shrink-0 ${SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME}`}
            strokeWidth={1.75}
          />
          <span className="min-w-0 flex-1 truncate">
            {projectName
              ? t('sidebar.projectWindow.searchProject', 'Search {{project}}', {
                  project: projectName
                })
              : t('auto.components.sidebar.SidebarNav.80611a8b10', 'Search')}
          </span>
          <span className="pointer-events-none hidden shrink-0 items-center gap-1 group-hover:flex group-focus-within:flex">
            {worktreePaletteShortcutCombos.map((combo) => (
              <ShortcutKeyCombo
                key={combo.keys.join('-')}
                keys={combo.keys}
                doubleTap={combo.doubleTap}
                size="compact"
              />
            ))}
          </span>
        </span>
      </Button>
      {projectScoped ? null : (
        <>
          <SetupGuideSidebarEntry />
          {appRailVisible ? null : (
            <React.Suspense fallback={null}>
              <LazySidebarTaskNavButton />
            </React.Suspense>
          )}
          {showArtifactsButton && !appRailVisible ? (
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
                    strokeWidth={artifactsActive ? 2.25 : 1.75}
                  />
                  <span className="flex-1">
                    {t('auto.components.sidebar.SidebarNav.artifacts', 'Artifacts')}
                  </span>
                </button>
              </ContextMenuTrigger>
              <HideSidebarMenu onHide={hideArtifactsButton} />
            </ContextMenu>
          ) : null}
          {showSkillsButton && !appRailVisible ? (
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
                    strokeWidth={skillsActive ? 2.25 : 1.75}
                  />
                  <span className="flex-1">
                    {t('auto.components.sidebar.SidebarNav.skills', 'Skills')}
                  </span>
                </button>
              </ContextMenuTrigger>
              <HideSidebarMenu onHide={hideSkillsButton} />
            </ContextMenu>
          ) : null}
          {showPluginsButton && !appRailVisible ? (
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
                    strokeWidth={pluginsActive ? 2.25 : 1.75}
                  />
                  <span className="flex-1">
                    {t('auto.components.settings.PluginsSettingsSection.title', 'Plugins')}
                  </span>
                </button>
              </ContextMenuTrigger>
              <HideSidebarMenu onHide={hidePluginsButton} />
            </ContextMenu>
          ) : null}
          {showAutomationsButton && !appRailVisible ? (
            <ContextMenu>
              <ContextMenuTrigger asChild>
                <button
                  type="button"
                  onClick={openAutomationsPage}
                  aria-current={automationsActive ? 'page' : undefined}
                  className={sidebarNavigation({ active: automationsActive })}
                >
                  <CalendarClock
                    className={cn(
                      'size-4 shrink-0',
                      !automationsActive && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME
                    )}
                    strokeWidth={automationsActive ? 2.25 : 1.75}
                  />
                  <span className="flex-1">
                    {t('auto.components.sidebar.SidebarNav.f323383e9a', 'Automations')}
                  </span>
                </button>
              </ContextMenuTrigger>
              <HideSidebarMenu onHide={hideAutomationsButton} />
            </ContextMenu>
          ) : null}
          {botsEnabled && showBotsButton && !appRailVisible ? (
            <SidebarBotsNavButton
              open={botsDialogOpen}
              onOpen={() => setBotsDialogOpen(true)}
              onHide={hideBotsButton}
            />
          ) : null}
          {showAgentDashboardButton ? (
            <React.Suspense fallback={null}>
              <AgentDashboardSidebarEntry />
            </React.Suspense>
          ) : null}
          {showMobileButton && !appRailVisible ? (
            <SidebarMobileNavButton active={mobileActive} />
          ) : null}
          {!appRailVisible ? (
            <SidebarMoreNavButton
              botsEnabled={botsEnabled}
              pluginsAvailable={pluginsAvailable}
              showTasksButton={showTasksButton}
              showArtifactsButton={showArtifactsButton}
              showSkillsButton={showSkillsButton}
              showPluginsButton={showPluginsButton}
              showAutomationsButton={showAutomationsButton}
              showBotsButton={showBotsButton}
              showMobileButton={showMobileButton}
              onOpenBots={() => setBotsDialogOpen(true)}
            />
          ) : null}
          {botsEnabled && !appRailVisible ? (
            <SidebarBotsDialog open={botsDialogOpen} onOpenChange={setBotsDialogOpen} />
          ) : null}
        </>
      )}
    </div>
  )
})

export default SidebarNav
