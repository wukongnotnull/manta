import React, { useCallback } from 'react'
import { ArrowsInSimple, ArrowsOutSimple, ListChecks, Plus } from '@phosphor-icons/react'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { UISlicePreferences } from '@/store/slices/ui/ui-slice-contract-preferences'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatOptionalPrimaryShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { useTranslate } from '@/i18n/use-translate'
import { openWorkspaceCreationComposerWithTourHandoff } from '../../contextual-tours/workspace-creation-tour-handoff'
import {
  openProjectWindowCreateComposer,
  openWorkspaceWindowCreateComposer
} from '@/lib/workspace/creation/project-window-create-target'
import { SidebarGroupAndSortMenu } from '../worktree-list/controls/SidebarGroupAndSortMenu'

function NewWorkspaceButton({
  preserveWorkspaceBoardOpen,
  projectScoped = false,
  windowScoped = false
}: {
  preserveWorkspaceBoardOpen: boolean
  projectScoped?: boolean
  windowScoped?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const keybindings = useAppStoreKey('keybindings')
  // Show the primary create shortcut so aliases do not crowd the tooltip.
  const shortcutLabel = formatOptionalPrimaryShortcutLabel('workspace.create', keybindings)
  const label = t('auto.components.sidebar.SidebarHeader.92154beb7e', 'New workspace')

  const handleCreateWorkspace = useCallback(() => {
    if (projectScoped && openProjectWindowCreateComposer('sidebar')) {
      return
    }
    if (windowScoped && openWorkspaceWindowCreateComposer('sidebar')) {
      return
    }
    openWorkspaceCreationComposerWithTourHandoff()
  }, [projectScoped, windowScoped])

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost-muted"
          size="icon-xs"
          type="button"
          aria-label={label}
          data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
          data-contextual-tour-target="workspace-create-control"
          onClick={handleCreateWorkspace}
        >
          <Plus className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
        {shortcutLabel ? <span className="ml-1.5 text-background/60">{shortcutLabel}</span> : null}
      </TooltipContent>
    </Tooltip>
  )
}

type QuickStatusSortSnapshot = Pick<UISlicePreferences, 'groupBy' | 'sortBy' | 'sortDirection'>

const DEFAULT_FALLBACK_VIEW: QuickStatusSortSnapshot = {
  groupBy: 'repo',
  sortBy: 'recent',
  sortDirection: 'desc'
}

let previousViewBeforeQuickStatusSort: QuickStatusSortSnapshot | null = null

function QuickStatusSortButton({
  preserveWorkspaceBoardOpen
}: {
  preserveWorkspaceBoardOpen: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const groupBy = useAppStoreKey('groupBy')
  const sortBy = useAppStoreKey('sortBy')
  const sortDirection = useAppStoreKey('sortDirection')
  const active = groupBy === 'workspace-status' && sortBy === 'recent' && sortDirection === 'desc'
  const label = active
    ? t('sidebar.groupAndSort.restorePreviousView', 'Restore previous grouping and sort')
    : t('sidebar.groupAndSort.quickStatusRecent', 'Group by status (Last updated, descending)')

  const handleClick = useCallback(() => {
    const state = useAppStore.getState()
    const isCurrentlyActive =
      state.groupBy === 'workspace-status' &&
      state.sortBy === 'recent' &&
      state.sortDirection === 'desc'
    if (isCurrentlyActive) {
      const target = previousViewBeforeQuickStatusSort ?? DEFAULT_FALLBACK_VIEW
      previousViewBeforeQuickStatusSort = null
      appStoreActions.setGroupBy(target.groupBy)
      appStoreActions.setSortBy(target.sortBy)
      appStoreActions.setSortDirection(target.sortDirection)
      return
    }
    previousViewBeforeQuickStatusSort = {
      groupBy: state.groupBy,
      sortBy: state.sortBy,
      sortDirection: state.sortDirection
    }
    appStoreActions.setGroupBy('workspace-status')
    appStoreActions.setSortBy('recent')
    appStoreActions.setSortDirection('desc')
  }, [])

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={active ? 'muted-field-icon' : 'ghost-muted'}
          size="icon-xs"
          type="button"
          aria-label={label}
          aria-pressed={active}
          data-quick-status-sort-button=""
          data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
          onClick={handleClick}
        >
          <ListChecks className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

function SessionsExpandButton({
  expanded,
  onToggle,
  preserveWorkspaceBoardOpen
}: {
  expanded: boolean
  onToggle: () => void
  preserveWorkspaceBoardOpen: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const label = expanded
    ? t('sidebar.sessionsExpand.restore', 'Restore sessions position')
    : t('sidebar.sessionsExpand.expand', 'Expand sessions to fill sidebar')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={expanded ? 'muted-field-icon' : 'ghost-muted'}
          size="icon-xs"
          type="button"
          aria-label={label}
          aria-pressed={expanded}
          data-sessions-expand-button=""
          data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
          onClick={onToggle}
        >
          {expanded ? (
            <ArrowsInSimple className="size-3.5" />
          ) : (
            <ArrowsOutSimple className="size-3.5" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function SidebarHeaderActions({
  onWorkspaceBoardMenuOpenChange,
  agentsViewActive = false,
  activityOptionsTarget,
  projectScoped = false,
  windowScoped = false,
  activityBell,
  sessionsExpanded = false,
  onToggleSessionsExpanded
}: {
  onWorkspaceBoardMenuOpenChange: (open: boolean) => void
  agentsViewActive?: boolean
  activityOptionsTarget?: React.Ref<HTMLDivElement>
  projectScoped?: boolean
  windowScoped?: boolean
  /** Always-visible activity bell, placed beside New workspace so hover-only controls leave no gap. */
  activityBell?: React.ReactNode
  sessionsExpanded?: boolean
  onToggleSessionsExpanded?: () => void
}): React.JSX.Element {
  return (
    <div className="flex shrink-0 items-center gap-1" data-sidebar-header-actions="">
      {agentsViewActive ? null : (
        <>
          <QuickStatusSortButton preserveWorkspaceBoardOpen />
          <SidebarGroupAndSortMenu
            preserveWorkspaceBoardOpen
            onMenuOpenChange={onWorkspaceBoardMenuOpenChange}
          />
        </>
      )}
      <div ref={activityOptionsTarget} className="flex size-6 shrink-0 items-center empty:hidden" />
      {activityBell}
      {onToggleSessionsExpanded ? (
        <SessionsExpandButton
          expanded={sessionsExpanded}
          onToggle={onToggleSessionsExpanded}
          preserveWorkspaceBoardOpen
        />
      ) : null}
      {/* Scoped windows need their create affordance; the main sidebar keeps Manta's layout. */}
      {projectScoped || windowScoped ? (
        <NewWorkspaceButton
          preserveWorkspaceBoardOpen
          projectScoped={projectScoped}
          windowScoped={windowScoped}
        />
      ) : null}
    </div>
  )
}
