import React, { useCallback, useRef } from 'react'
import { FolderPlus } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { AddRepoDialogEntryRequest } from '../project-admission/dialog/add-repo-dialog-types'
import { AddProjectMenu } from '../project-admission/menu/AddProjectMenu'
import SidebarWorkspaceOptionsMenu from '../worktree-list/controls/SidebarWorkspaceOptionsMenu'

function AddProjectButton({
  preserveWorkspaceBoardOpen,
  onMenuOpenChange
}: {
  preserveWorkspaceBoardOpen: boolean
  onMenuOpenChange?: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const openModal = useAppStore((s) => s.openModal)
  const label = t('auto.components.sidebar.SidebarHeader.addProject', 'Add project')
  const handleOpenEntryRequest = useCallback(
    (entryRequest: AddRepoDialogEntryRequest) => {
      openModal('add-repo', { entryRequest })
    },
    [openModal]
  )

  return (
    <AddProjectMenu
      side="bottom"
      align="start"
      tooltipLabel={label}
      tooltipSide="bottom"
      preserveWorkspaceBoardOpen={preserveWorkspaceBoardOpen}
      onOpenChange={onMenuOpenChange}
      onOpenEntryRequest={handleOpenEntryRequest}
    >
      <Button
        variant="ghost"
        size="icon-xs"
        type="button"
        className="text-muted-foreground"
        aria-label={label}
        data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
      >
        <FolderPlus className="size-3.5" strokeWidth={2.25} />
      </Button>
    </AddProjectMenu>
  )
}

export function SidebarHeaderActions({
  onWorkspaceBoardMenuOpenChange,
  agentsViewActive = false,
  inboxShowing = false,
  activityOptionsTarget
}: {
  onWorkspaceBoardMenuOpenChange: (open: boolean) => void
  agentsViewActive?: boolean
  /** Rail on with Activity open: the header is Activity's alone, so the project controls leave. */
  inboxShowing?: boolean
  activityOptionsTarget?: React.Ref<HTMLDivElement>
}): React.JSX.Element {
  const openMenusRef = useRef({ options: false, addProject: false })
  const updateMenuOpen = useCallback(
    (menu: 'options' | 'addProject', open: boolean) => {
      openMenusRef.current[menu] = open
      onWorkspaceBoardMenuOpenChange(
        openMenusRef.current.options || openMenusRef.current.addProject
      )
    },
    [onWorkspaceBoardMenuOpenChange]
  )

  return (
    <div className="flex shrink-0 items-center gap-1" data-sidebar-header-actions="">
      <div
        ref={activityOptionsTarget}
        // The inbox adds Mark all read beside its options, so its slot grows with them.
        className={
          inboxShowing
            ? 'flex h-6 shrink-0 items-center gap-1'
            : 'flex size-6 shrink-0 items-center'
        }
      >
        {agentsViewActive ? null : (
          <SidebarWorkspaceOptionsMenu
            preserveWorkspaceBoardOpen
            onMenuOpenChange={(open) => updateMenuOpen('options', open)}
          />
        )}
      </div>
      {inboxShowing ? null : (
        <AddProjectButton
          preserveWorkspaceBoardOpen
          onMenuOpenChange={(open) => updateMenuOpen('addProject', open)}
        />
      )}
    </div>
  )
}
