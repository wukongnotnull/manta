import React, { Suspense, useState } from 'react'
import { Archive, FunnelSimple } from '@phosphor-icons/react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { currentWindowProjectScope } from '@/lib/workspace/ownership/window-ownership-client'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  getRenderedDateCollapseKeys,
  getRenderedProjectCollapseKeys,
  getRenderedStatusCollapseKeys,
  setAllProjectsCollapsed
} from '../listing/project-collapse-all'
import { computeUnmountedSidebarRows } from '../listing/visible-worktrees'
import { cancelPendingProjectsReveal } from '../navigation/pending-reveal-inputs'
import { OptionChoiceSubmenu } from './OptionChoiceSubmenu'
import { setShowSleepingWorkspacesKeepingActiveRow } from './sleeping-workspaces-visibility'
import { SidebarOptionsPopover } from './SidebarOptionsPopover'
import { useWorkspaceOptionsFilterBadge } from './use-workspace-options-filter-badge'
import {
  ClearProjectFilterOptionItem,
  WorkspaceScopeFilterItems
} from './workspace-options-menu-items'

const LazyWorktreeCardsKeptHintContent = lazy(
  () =>
    import('../../workspace-card/template/WorktreeCardsIntroNotice').then((module) => ({
      default: module.WorktreeCardsKeptHintContent
    })),
  { reloadKey: 'worktree-cards-kept-hint-content' }
)

const dismissKeptHint = (): void => useAppStore.getState().setWorktreeCardsIntroKeptHintOpen(false)

function setProjectsCollapsed(collapsed: boolean): void {
  const state = useAppStore.getState()
  const keys =
    state.groupBy === 'date'
      ? getRenderedDateCollapseKeys(state)
      : state.groupBy === 'workspace-status'
        ? getRenderedStatusCollapseKeys(state)
        : getRenderedProjectCollapseKeys(computeUnmountedSidebarRows())
  if (keys.length === 0) {
    return
  }
  void appStoreActions.recordFeatureInteraction('projects-collapse-all')
  if (collapsed) {
    cancelPendingProjectsReveal()
  }
  appStoreActions.setCollapsedGroups(
    setAllProjectsCollapsed(state.collapsedGroups, keys, collapsed)
  )
}

function ShowCheckboxItem({
  label,
  checked,
  onCheckedChange,
  disabled = false
}: {
  label: string
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <DropdownMenuCheckboxItem
      checked={checked}
      disabled={disabled}
      onSelect={(event) => event.preventDefault()}
      onCheckedChange={onCheckedChange}
    >
      {label}
    </DropdownMenuCheckboxItem>
  )
}

function SleepingWorkspacesShowItem(): React.JSX.Element {
  const t = useTranslate()
  const checked = useAppStoreKey('showSleepingWorkspaces')
  return (
    <ShowCheckboxItem
      label={t('sidebar.groupAndSort.showSleeping', 'Sleeping workspaces')}
      checked={checked}
      onCheckedChange={setShowSleepingWorkspacesKeepingActiveRow}
    />
  )
}

type HiddenWorkspaceField =
  | 'hideDefaultBranchWorkspace'
  | 'hideAutomationGeneratedWorkspaces'
  | 'hideCliCreatedWorkspaces'
  | 'hideDetachedHeadWorkspaces'
  | 'hideWorkspacesFromOtherDevices'

function HiddenWorkspaceShowItem({
  field,
  label,
  setHidden
}: {
  field: HiddenWorkspaceField
  label: string
  setHidden: (hidden: boolean) => void
}): React.JSX.Element {
  const hidden = useAppStoreKey(field)
  return (
    <ShowCheckboxItem
      label={label}
      checked={!hidden}
      onCheckedChange={(checked) => setHidden(!checked)}
    />
  )
}

function PlaceholderShowItems(): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <ShowCheckboxItem label={t('sidebar.groupAndSort.metadata', 'Metadata')} checked disabled />
      <ShowCheckboxItem label={t('sidebar.groupAndSort.scheduled', 'Scheduled')} checked disabled />
      <ShowCheckboxItem
        label={t('sidebar.groupAndSort.sideChats', 'Side chats')}
        checked
        disabled
      />
      <ShowCheckboxItem
        label={t('sidebar.groupAndSort.emptyGroups', 'Empty groups')}
        checked
        disabled
      />
      <ShowCheckboxItem
        label={t('sidebar.groupAndSort.listsInFull', 'Lists in full')}
        checked={false}
        disabled
      />
    </>
  )
}

const ArchivedSessionsDialog = lazy(() => import('./ArchivedSessionsDialog'), {
  reloadKey: 'archived-sessions-dialog'
})

type GroupAndSortProps = {
  preserveWorkspaceBoardOpen?: boolean
  onMenuOpenChange?: (open: boolean) => void
}

export function SidebarGroupAndSortMenu(props: GroupAndSortProps): React.JSX.Element {
  const [archiveOpen, setArchiveOpen] = useState(false)
  return (
    <>
      <GroupAndSortOptions {...props} onViewArchived={() => setArchiveOpen(true)} />
      {archiveOpen && (
        <Suspense fallback={null}>
          <ArchivedSessionsDialog onClose={() => setArchiveOpen(false)} />
        </Suspense>
      )}
    </>
  )
}

function GroupAndSortOptions({
  preserveWorkspaceBoardOpen = false,
  onMenuOpenChange,
  onViewArchived
}: GroupAndSortProps & { onViewArchived: () => void }): React.JSX.Element {
  const t = useTranslate()
  useUiLanguageRevision()
  const groupBy = useAppStoreKey('groupBy')
  const sortBy = useAppStoreKey('sortBy')
  const sortDirection = useAppStoreKey('sortDirection')
  const keptHintOpen = useAppStoreKey('worktreeCardsIntroKeptHintOpen')
  const { showClearProjectFilter } = useWorkspaceOptionsFilterBadge()
  const label = t('sidebar.groupAndSort.title', 'Group and sort')
  const preserveOpen = preserveWorkspaceBoardOpen ? '' : undefined
  const projectScoped = Boolean(currentWindowProjectScope())
  const collapseDisabled =
    (groupBy !== 'repo' && groupBy !== 'date' && groupBy !== 'workspace-status') || projectScoped

  const groupChoices = [
    {
      id: 'date',
      label: t('sidebar.groupAndSort.groupDate', 'Date'),
      description: null
    },
    {
      id: 'workspace-status',
      label: t('sidebar.groupAndSort.groupStatus', 'Status'),
      description: null
    },
    {
      id: 'pr-status',
      label: t('sidebar.groupAndSort.groupPr', 'PR'),
      description: null
    },
    {
      id: 'repo',
      label: t('sidebar.groupAndSort.groupFolder', 'Folder'),
      description: null
    },
    {
      id: 'environment',
      label: t('sidebar.groupAndSort.groupEnvironment', 'Environment'),
      description: null,
      disabled: true
    },
    { id: 'none', label: t('sidebar.groupAndSort.groupNone', 'None'), description: null }
  ] as const

  const sortChoices = [
    {
      id: 'recent',
      label: t('sidebar.groupAndSort.sortLastUpdated', 'Last updated'),
      description: null
    },
    {
      id: 'created',
      label: t('sidebar.groupAndSort.sortDateCreated', 'Date created'),
      description: null
    },
    { id: 'name', label: t('sidebar.groupAndSort.sortName', 'Name'), description: null },
    {
      id: 'smart',
      label: t('sidebar.groupAndSort.sortAgentActivity', 'Agent activity'),
      description: t(
        'sidebar.groupAndSort.sortAgentActivityDescription',
        'Agents that need attention, then most recent activity.'
      )
    },
    { id: 'repo', label: t('sidebar.groupAndSort.sortProject', 'Project'), description: null },
    {
      id: 'manual',
      label: t('sidebar.groupAndSort.sortManual', 'Manual'),
      description: t(
        'sidebar.groupAndSort.sortManualDescription',
        'Drag workspaces to arrange them within each group.'
      )
    }
  ] as const

  const sortDirectionChoices = [
    {
      id: 'desc',
      label: t('sidebar.groupAndSort.sortDescending', 'Descending'),
      description: null
    },
    {
      id: 'asc',
      label: t('sidebar.groupAndSort.sortAscending', 'Ascending'),
      description: null
    }
  ] as const

  const activityChoices = [
    {
      id: '1d',
      label: t('sidebar.groupAndSort.activity1d', '1d'),
      description: null,
      disabled: true
    },
    {
      id: '3d',
      label: t('sidebar.groupAndSort.activity3d', '3d'),
      description: null,
      disabled: true
    },
    {
      id: '7d',
      label: t('sidebar.groupAndSort.activity7d', '7d'),
      description: null,
      disabled: true
    },
    {
      id: '30d',
      label: t('sidebar.groupAndSort.activity30d', '30d'),
      description: null,
      disabled: true
    },
    {
      id: 'all',
      label: t('sidebar.groupAndSort.activityAll', 'All'),
      description: null,
      disabled: true
    }
  ] as const

  return (
    <SidebarOptionsPopover
      ariaLabel={label}
      tooltip={label}
      icon={<FunnelSimple className="size-3.5" />}
      contentClassName="w-60"
      preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      onMenuOpenChange={onMenuOpenChange}
      hint={{
        open: keptHintOpen,
        onDismiss: dismissKeptHint,
        content: keptHintOpen ? (
          <Suspense fallback={null}>
            <LazyWorktreeCardsKeptHintContent />
          </Suspense>
        ) : null
      }}
    >
      <ClearProjectFilterOptionItem showClearProjectFilter={showClearProjectFilter} />
      <OptionChoiceSubmenu
        label={t('sidebar.groupAndSort.groupBy', 'Group by')}
        choices={groupChoices}
        value={groupBy}
        onChange={(next) => {
          if (next !== 'environment') {
            appStoreActions.setGroupBy(next)
          }
        }}
        preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      />
      <OptionChoiceSubmenu
        label={t('sidebar.groupAndSort.sortBy', 'Sort by')}
        choices={sortChoices}
        value={sortBy}
        onChange={appStoreActions.setSortBy}
        secondaryGroup={{
          choices: sortDirectionChoices,
          value: sortDirection,
          onChange: appStoreActions.setSortDirection
        }}
        preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      />
      <OptionChoiceSubmenu
        label={t('sidebar.groupAndSort.lastActivity', 'Last activity')}
        choices={activityChoices}
        value="all"
        onChange={() => {}}
        preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <span className="flex flex-1 items-center justify-between">
            <span>{t('sidebar.groupAndSort.show', 'Show')}</span>
          </span>
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-56" data-workspace-board-preserve-open={preserveOpen}>
          <PlaceholderShowItems />
          <DropdownMenuSeparator />
          <SleepingWorkspacesShowItem />
          <HiddenWorkspaceShowItem
            field="hideDefaultBranchWorkspace"
            label={t('sidebar.groupAndSort.showDefaultBranch', 'Default branch')}
            setHidden={appStoreActions.setHideDefaultBranchWorkspace}
          />
          <HiddenWorkspaceShowItem
            field="hideAutomationGeneratedWorkspaces"
            label={t('sidebar.groupAndSort.showAutomationCreated', 'Automation-created workspaces')}
            setHidden={appStoreActions.setHideAutomationGeneratedWorkspaces}
          />
          <HiddenWorkspaceShowItem
            field="hideCliCreatedWorkspaces"
            label={t('sidebar.groupAndSort.showCliCreated', 'CLI-created workspaces')}
            setHidden={appStoreActions.setHideCliCreatedWorkspaces}
          />
          <HiddenWorkspaceShowItem
            field="hideDetachedHeadWorkspaces"
            label={t('sidebar.groupAndSort.showDetachedHead', 'Detached HEAD workspaces')}
            setHidden={appStoreActions.setHideDetachedHeadWorkspaces}
          />
          <HiddenWorkspaceShowItem
            field="hideWorkspacesFromOtherDevices"
            label={t('sidebar.groupAndSort.showOtherClients', 'Other-client workspaces')}
            setHidden={appStoreActions.setHideWorkspacesFromOtherDevices}
          />
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <WorkspaceScopeFilterItems preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen} />
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled={collapseDisabled} onSelect={() => setProjectsCollapsed(true)}>
        {t('sidebar.groupAndSort.collapseAll', 'Collapse all')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled={collapseDisabled} onSelect={() => setProjectsCollapsed(false)}>
        {t('sidebar.groupAndSort.expandAll', 'Expand all')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled>
        {t('sidebar.groupAndSort.newSection', 'New section')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem disabled>
        {t('sidebar.groupAndSort.resetDefaults', 'Reset to defaults')}
      </DropdownMenuItem>
      <DropdownMenuItem disabled>{t('sidebar.groupAndSort.viewAll', 'View all')}</DropdownMenuItem>
      <DropdownMenuItem onSelect={onViewArchived}>
        <Archive />
        {t('sidebar.sessionArchive.title', 'Archived sessions')}
      </DropdownMenuItem>
    </SidebarOptionsPopover>
  )
}
