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
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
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
import {
  resolveEffectiveAgentSurface,
  saveAgentDefaultSurface
} from '@/lib/agent-session/launch/native-chat-provider-choice'
import { useTranslate } from '@/i18n/use-translate'

const getAppStoreState = (): ReturnType<typeof useAppStore.getState> => useAppStore.getState()
const clearProjectFilter = (): void => getAppStoreState().setFilterRepoIds([])

type OptionItemProps = {
  preserveWorkspaceBoardOpen: boolean
  hostOptions: SidebarHostOption[]
}

function HostsOptionItem({
  preserveWorkspaceBoardOpen,
  hostOptions
}: OptionItemProps): JSX.Element {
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

function AgentOpenModeOptionItem({ preserveWorkspaceBoardOpen }: OptionItemProps): JSX.Element {
  const t = useTranslate()
  const surface = useAppStoreKey('settings', (settings) => resolveEffectiveAgentSurface(settings))
  const chatLabel = t('sidebar.projectSessions.agentModeChat', 'Chat mode')
  const terminalLabel = t('sidebar.projectSessions.agentModeTerminal', 'Terminal mode')
  const handleChange = (next: string): void => {
    if (next !== 'chat' && next !== 'terminal') {
      return
    }
    const state = getAppStoreState()
    if (!state.settings) {
      return
    }
    void saveAgentDefaultSurface({
      surface: next,
      fallbackSettings: state.settings,
      updateSettings: state.updateSettingsOrThrow
    })
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <span className="flex flex-1 items-center justify-between gap-3">
          <span>{t('sidebar.projectSessions.agentMode', 'Agent open mode')}</span>
          <span className="text-2xs font-medium text-muted-foreground">
            {surface === 'terminal' ? terminalLabel : chatLabel}
          </span>
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className="w-44"
        data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
      >
        <DropdownMenuRadioGroup value={surface} onValueChange={handleChange}>
          <DropdownMenuRadioItem value="chat">{chatLabel}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="terminal">{terminalLabel}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

function ProjectOrderOptionItem({ preserveWorkspaceBoardOpen }: OptionItemProps): JSX.Element {
  const t = useTranslate()
  const projectOrderBy = useAppStoreKey('projectOrderBy')
  const { setProjectOrderBy } = getAppStoreState()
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

export function WorkspaceOptionsMenuItems({
  preserveWorkspaceBoardOpen = false,
  showClearProjectFilter
}: {
  preserveWorkspaceBoardOpen?: boolean
  showClearProjectFilter: boolean
}): JSX.Element {
  const t = useTranslate()
  const repoCount = useUserManagedRepos().length
  const { hostOptions } = useSidebarHostScopeOptions()
  const projectScoped = isProjectWindow() || isSingleWorkspaceWindow()
  const showHosts = !projectScoped && shouldShowHostScopeControls(hostOptions)
  const showProjects = !projectScoped && repoCount > 1

  return (
    <>
      {showClearProjectFilter && (
        <>
          <DropdownMenuItem onSelect={clearProjectFilter}>
            {t(
              'auto.components.sidebar.SidebarWorkspaceOptionsMenu.clearProjectFilter',
              'Clear project filter'
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      )}
      <AgentOpenModeOptionItem
        preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
        hostOptions={hostOptions}
      />
      {projectScoped ? null : (
        <ProjectOrderOptionItem
          preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
          hostOptions={hostOptions}
        />
      )}
      {(showProjects || showHosts) && (
        <>
          <DropdownMenuSeparator />
          <SectionHeading section="show" />
          {showHosts && (
            <HostsOptionItem
              preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
              hostOptions={hostOptions}
            />
          )}
          {showProjects && (
            <SidebarRepositoryFilterSection
              preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
            />
          )}
        </>
      )}
    </>
  )
}
