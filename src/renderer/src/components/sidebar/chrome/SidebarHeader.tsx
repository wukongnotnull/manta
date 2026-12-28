import React, { useId } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { SidebarHeaderActions } from './sidebar-header-actions'
import { SidebarSectionExpandButton } from './SidebarSectionExpandButton'
import { cn } from '@/lib/class-names'
import { cancelPendingProjectsReveal } from '../worktree-list/navigation/pending-reveal-inputs'
import { SidebarSectionHeader } from '../SidebarSectionHeader'
import { PROJECTS_SECTION_GROUP_KEY } from '../../../../../shared/sidebar-list/sections/group-keys'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { preloadSidebarActivityList } from '@/components/activity/sidebar/sidebar-activity-list-preload'
import { Bell } from '@phosphor-icons/react'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import { appStoreActions } from '@/store/actions'

const LazyAgentsSidebarIntroPopoverContent = lazyWithPreload(
  () =>
    import('./AgentsSidebarIntroPopoverContent').then((module) => ({
      default: module.AgentsSidebarIntroPopoverContent
    })),
  { reloadKey: 'agents-sidebar-intro-popover-content' }
)

type SidebarHeaderProps = {
  activityBadgeTarget?: React.Ref<HTMLSpanElement>
  /** Receives the activity summary ("Needs You: 3") while the bell's tooltip is open. */
  activityTooltipTarget?: React.Ref<HTMLSpanElement>
  onWorkspaceBoardMenuOpenChange: (open: boolean) => void
  activityOptionsTarget?: React.Ref<HTMLDivElement>
  /** Only with Bots present in main, or in popped-out windows where the header stays visible when folded. */
  collapsible?: boolean
  /** Enables dragging to reorder top-level sections; defaults to `collapsible`. */
  reorderable?: boolean
  /** Omit top margin when sitting directly under a popped-out window toolbar. */
  flushTop?: boolean
  projectsCollapseTarget?: React.Ref<HTMLDivElement>
  /** True inside a project window: fixes + creation to this project. */
  projectScoped?: boolean
  /** True inside a popped-out workspace or project window: hides app-wide controls (Activity bell, Add project). */
  windowScoped?: boolean
  sessionsExpanded?: boolean
  onToggleSessionsExpanded?: () => void
}

const SidebarHeader = React.memo(function SidebarHeader({
  activityBadgeTarget,
  activityTooltipTarget,
  onWorkspaceBoardMenuOpenChange,
  activityOptionsTarget,
  collapsible = false,
  reorderable,
  flushTop = false,
  projectsCollapseTarget,
  projectScoped = false,
  windowScoped = false,
  sessionsExpanded = false,
  onToggleSessionsExpanded
}: SidebarHeaderProps) {
  const t = useTranslate()
  const scopedWindow = projectScoped || windowScoped
  const sidebarBody = useAppStoreKey('sidebarBody', (sidebarBody) =>
    scopedWindow ? 'workspaces' : (sidebarBody ?? 'workspaces')
  )
  const groupBy = useAppStoreKey('groupBy')
  const setSidebarBody = appStoreActions.setSidebarBody
  const updateSettings = appStoreActions.updateSettings
  const agentsViewActive = sidebarBody === 'agents'
  const activityBadgeId = useId()
  const agentsSidebarIntroShown = useAppStoreKey(
    'settings',
    (settings) => settings?.agentsSidebarIntroShown === true
  )
  const migratedFromExperimental = useAppStoreKey(
    'settings',
    (settings) => settings?.agentsSidebarMigratedFromExperimental === true
  )
  const introTitleId = useId()
  const introDescriptionId = useId()
  // Existing users who opted into the former Experimental Agents view get one explanation.
  const introOpen = migratedFromExperimental && !agentsSidebarIntroShown && !scopedWindow
  const hasOpenedIntro = useLatchedOpen(introOpen)
  const acknowledgeIntro = React.useCallback(() => {
    void updateSettings?.({ agentsSidebarIntroShown: true })
  }, [updateSettings])
  const projectsCollapsed = useAppStoreKey(
    'collapsedGroups',
    (collapsedGroups) => collapsible && collapsedGroups.has(PROJECTS_SECTION_GROUP_KEY)
  )
  const toggleCollapsedGroup = appStoreActions.toggleCollapsedGroup
  const sidebarTitle =
    groupBy === 'repo' || groupBy === 'date' || groupBy === 'workspace-status'
      ? t('dashboard.sidebar.sessions', 'Sessions')
      : t('dashboard.sidebar.workspaces', 'Workspaces')
  const activityLabel = t(
    agentsViewActive ? 'dashboard.sidebar.closeActivity' : 'dashboard.sidebar.openActivity',
    agentsViewActive ? 'Turn off activity view' : 'View activity'
  )

  const fold = collapsible
    ? {
        collapsed: projectsCollapsed,
        label: projectsCollapsed
          ? t('sidebar.projectsSection.expand', 'Expand {{title}}', { title: sidebarTitle })
          : t('sidebar.projectsSection.collapse', 'Collapse {{title}}', {
              title: sidebarTitle
            }),
        onToggle: () => {
          if (!projectsCollapsed) {
            cancelPendingProjectsReveal()
          }
          toggleCollapsedGroup(PROJECTS_SECTION_GROUP_KEY)
        }
      }
    : undefined

  return (
    <SidebarSectionHeader
      title={sidebarTitle}
      sectionId={groupBy === 'repo' ? 'projects' : 'workspaces'}
      reorderable={reorderable ?? collapsible}
      flushTop={flushTop}
      fold={fold}
      tourTarget={groupBy === 'repo' ? 'projects-collapse-all' : undefined}
      // Removing the portal target also dismisses the collapse-all tour when folded.
      titleAccessory={
        projectsCollapsed ? null : (
          <div className={cn('relative flex shrink-0 items-center', sessionsExpanded && 'ml-1.5')}>
            {onToggleSessionsExpanded ? (
              <SidebarSectionExpandButton
                expanded={sessionsExpanded}
                onToggle={onToggleSessionsExpanded}
                label={
                  sessionsExpanded
                    ? t('sidebar.sessionsExpand.restore', 'Restore sessions position')
                    : t('sidebar.sessionsExpand.expand', 'Expand sessions to fill sidebar')
                }
                dataAttribute="sessions"
                preserveWorkspaceBoardOpen
              />
            ) : null}
            <div
              ref={projectsCollapseTarget}
              className="relative flex shrink-0 items-center empty:hidden"
            />
          </div>
        )
      }
      actions={
        <SidebarHeaderActions
          onWorkspaceBoardMenuOpenChange={onWorkspaceBoardMenuOpenChange}
          agentsViewActive={agentsViewActive}
          activityOptionsTarget={activityOptionsTarget}
          projectScoped={projectScoped}
          windowScoped={scopedWindow}
          activityBell={
            scopedWindow ? null : (
              <Popover
                open={introOpen}
                onOpenChange={(open) => {
                  if (!open) {
                    acknowledgeIntro()
                  }
                }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex shrink-0">
                      <PopoverAnchor asChild>
                        <Button
                          type="button"
                          variant={agentsViewActive ? 'muted-field-icon' : 'ghost-muted'}
                          size="icon-xs"
                          className="relative"
                          onPointerEnter={preloadSidebarActivityList}
                          onFocus={preloadSidebarActivityList}
                          aria-label={activityLabel}
                          aria-pressed={agentsViewActive}
                          aria-describedby={activityBadgeId}
                          onClick={() =>
                            setSidebarBody?.(agentsViewActive ? 'workspaces' : 'agents')
                          }
                        >
                          <Bell className="size-3.5" />
                          <span
                            id={activityBadgeId}
                            ref={activityBadgeTarget}
                            className="pointer-events-none absolute inset-0"
                          />
                        </Button>
                      </PopoverAnchor>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6}>
                    {activityLabel}
                    <span ref={activityTooltipTarget} className="block empty:hidden" />
                  </TooltipContent>
                </Tooltip>
                {hasOpenedIntro ? (
                  <LazyAgentsSidebarIntroPopoverContent.WithFallback
                    fallback={null}
                    recoveryEnabled={introOpen}
                    introTitleId={introTitleId}
                    introDescriptionId={introDescriptionId}
                    onAcknowledge={acknowledgeIntro}
                  />
                ) : null}
              </Popover>
            )
          }
        />
      }
    />
  )
})

export default SidebarHeader
