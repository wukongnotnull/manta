import React from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { SidebarHeaderActions } from './sidebar-header-actions'
import { SidebarSectionExpandButton } from './SidebarSectionExpandButton'
import { cn } from '@/lib/class-names'
import { cancelPendingProjectsReveal } from '../worktree-list/navigation/pending-reveal-inputs'
import { SidebarSectionHeader } from '../SidebarSectionHeader'
import { PROJECTS_SECTION_GROUP_KEY } from '../../../../../shared/sidebar-list/sections/group-keys'
import { appStoreActions } from '@/store/actions'

type SidebarHeaderProps = {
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
  /** True inside a popped-out workspace or project window: hides app-wide controls (Add project). */
  windowScoped?: boolean
  sessionsExpanded?: boolean
  onToggleSessionsExpanded?: () => void
}

const SidebarHeader = React.memo(function SidebarHeader({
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
  const agentsViewActive = sidebarBody === 'agents'
  const projectsCollapsed = useAppStoreKey(
    'collapsedGroups',
    (collapsedGroups) => collapsible && collapsedGroups.has(PROJECTS_SECTION_GROUP_KEY)
  )
  const toggleCollapsedGroup = appStoreActions.toggleCollapsedGroup
  const sidebarTitle =
    groupBy === 'repo' || groupBy === 'date' || groupBy === 'workspace-status'
      ? t('dashboard.sidebar.sessions', 'Sessions')
      : t('dashboard.sidebar.workspaces', 'Workspaces')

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
            onWorkspaceBoardMenuOpenChange(false)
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
        projectsCollapsed ? null : (
          <SidebarHeaderActions
            onWorkspaceBoardMenuOpenChange={onWorkspaceBoardMenuOpenChange}
            agentsViewActive={agentsViewActive}
            activityOptionsTarget={activityOptionsTarget}
            projectScoped={projectScoped}
            windowScoped={scopedWindow}
          />
        )
      }
    />
  )
})

export default SidebarHeader
