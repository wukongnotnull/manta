import type { JSX } from 'react'
import {
  isProjectWindow,
  isSingleWorkspaceWindow
} from '@/lib/workspace/ownership/window-ownership-client'

import { useUserManagedRepos } from '@/store/repos/user-managed-repos'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { OptionChoiceSubmenu } from './OptionChoiceSubmenu'
import SidebarRepositoryFilterSection from './SidebarRepositoryFilterSection'
import {
  getSidebarHostVisibilityLabel,
  shouldShowHostScopeControls,
  type SidebarHostOption
} from './sidebar-host-options'
import { useSidebarHostScopeOptions } from './use-sidebar-host-scope-options'
import { SidebarHostScopeMenuSection } from './SidebarHostScopeMenuSection'
import { PROJECT_ORDER_OPTIONS } from './sidebar-workspace-option-items'
import type { WorkspaceViewSection } from '../../../../../../shared/workspace-view/workspace-view-options'
import { useTranslate } from '@/i18n/use-translate'

const getAppStoreState = (): ReturnType<typeof useAppStore.getState> => useAppStore.getState()
const clearProjectFilter = (): void => getAppStoreState().setFilterRepoIds([])

function HostsOptionItem({
  preserveWorkspaceBoardOpen,
  hostOptions
}: {
  preserveWorkspaceBoardOpen: boolean
  hostOptions: SidebarHostOption[]
}): JSX.Element {
  const t = useTranslate()
  const visibleWorkspaceHostIds = useAppStoreKey('visibleWorkspaceHostIds')
  const { setWorkspaceHostScope, setVisibleWorkspaceHostIds } = getAppStoreState()
  return (
    <SidebarHostScopeMenuSection
      hostVisibilityLabel={getSidebarHostVisibilityLabel(visibleWorkspaceHostIds, hostOptions, t)}
      hostOptions={hostOptions}
      preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      setWorkspaceHostScope={setWorkspaceHostScope}
      visibleWorkspaceHostIds={visibleWorkspaceHostIds}
      setVisibleWorkspaceHostIds={setVisibleWorkspaceHostIds}
    />
  )
}

export function ClearProjectFilterOptionItem({
  showClearProjectFilter
}: {
  showClearProjectFilter: boolean
}): JSX.Element | null {
  const t = useTranslate()
  if (!showClearProjectFilter) {
    return null
  }
  return (
    <>
      <DropdownMenuItem onSelect={clearProjectFilter}>
        {t(
          'auto.components.sidebar.SidebarWorkspaceOptionsMenu.clearProjectFilter',
          'Clear project filter'
        )}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
    </>
  )
}

export function ProjectOrderOptionItem({
  preserveWorkspaceBoardOpen
}: {
  preserveWorkspaceBoardOpen: boolean
}): JSX.Element | null {
  const t = useTranslate()
  const projectOrderBy = useAppStoreKey('projectOrderBy')
  const { setProjectOrderBy } = getAppStoreState()
  if (isProjectWindow() || isSingleWorkspaceWindow()) {
    return null
  }
  return (
    <OptionChoiceSubmenu
      label={t('auto.components.sidebar.SidebarWorkspaceOptionsMenu.09faabd875', 'Project order')}
      choices={PROJECT_ORDER_OPTIONS}
      value={projectOrderBy}
      onChange={setProjectOrderBy}
      preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
    />
  )
}

/** A section's heading in the projects' options menu; the Bots options menu uses it too. */
export function SectionHeading({ section }: { section: WorkspaceViewSection }): JSX.Element | null {
  const t = useTranslate()
  switch (section) {
    case 'show':
      return (
        <DropdownMenuLabel>
          {t('auto.components.sidebar.SidebarWorkspaceOptionsMenu.selectionSection', 'Selection')}
        </DropdownMenuLabel>
      )
    case 'group':
      return (
        <DropdownMenuLabel>
          {t('auto.components.sidebar.SidebarWorkspaceOptionsMenu.dc0bb670bc', 'Group by')}
        </DropdownMenuLabel>
      )
    case 'arrange':
      return null
    case 'filters':
      return (
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[11px] font-semibold text-muted-foreground">
            {t('auto.components.sidebar.SidebarWorkspaceFilterSection.82594419ba', 'Filters')}
          </span>
        </div>
      )
  }
}

export function WorkspaceScopeFilterItems({
  preserveWorkspaceBoardOpen = false
}: {
  preserveWorkspaceBoardOpen?: boolean
}): JSX.Element | null {
  const repoCount = useUserManagedRepos().length
  const { hostOptions } = useSidebarHostScopeOptions()
  const projectScoped = isProjectWindow() || isSingleWorkspaceWindow()
  const showHosts = !projectScoped && shouldShowHostScopeControls(hostOptions)
  const showProjects = !projectScoped && repoCount > 1

  if (!showProjects && !showHosts) {
    return null
  }

  return (
    <>
      <DropdownMenuSeparator />
      {showHosts && (
        <HostsOptionItem
          preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
          hostOptions={hostOptions}
        />
      )}
      {showProjects && (
        <SidebarRepositoryFilterSection preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen} />
      )}
    </>
  )
}
