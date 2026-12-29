import React, { useState } from 'react'
import { DotsThree as Ellipsis, Plus } from '@phosphor-icons/react'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { useLatchedOpen } from '@/app-shell/root-surfaces/use-latched-open'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { openWorktreeCreateSessionComposer } from './header-create-workspace-target'
import { useEffectiveLaunchSurface } from '@/components/new-session/launch-surface-hooks'
import {
  handleRepoHeaderActionPointerDown,
  stopRepoHeaderKeyboardToggle
} from './header-event-guards'

const LazyWorktreeSubgroupActionsMenuContent = lazyWithRetry(
  () =>
    import('./WorktreeSubgroupActionsMenuContent').then((module) => ({
      default: module.WorktreeSubgroupActionsMenuContent
    })),
  { reloadKey: 'worktree-subgroup-actions-menu-content' }
)

export const WorktreeSubgroupHeaderButtons = React.memo(function WorktreeSubgroupHeaderButtons({
  worktree,
  label
}: {
  worktree: Worktree
  label: string
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const hasOpened = useLatchedOpen(open)
  const moreLabel = t('sidebar.projectSessions.moreOptions', 'More options')
  const surface = useEffectiveLaunchSurface()
  const createLabel = t(
    surface === 'terminal'
      ? 'sidebar.projectSessions.newTerminalSessionForProject'
      : 'sidebar.projectSessions.newChatSessionForProject',
    surface === 'terminal'
      ? 'New terminal session in {{value0}}'
      : 'New chat session in {{value0}}',
    { value0: label }
  )

  return (
    <>
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xxs"
                data-repo-header-action=""
                data-worktree-subgroup-actions-menu-trigger=""
                aria-label={moreLabel}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={stopRepoHeaderKeyboardToggle}
                onPointerDown={handleRepoHeaderActionPointerDown}
              >
                <Ellipsis className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {moreLabel}
          </TooltipContent>
        </Tooltip>
        {hasOpened ? (
          <React.Suspense fallback={null}>
            <LazyWorktreeSubgroupActionsMenuContent worktree={worktree} />
          </React.Suspense>
        ) : null}
      </DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xxs"
            data-repo-header-action=""
            data-worktree-subgroup-create-session=""
            aria-label={createLabel}
            onKeyDown={stopRepoHeaderKeyboardToggle}
            onPointerDown={handleRepoHeaderActionPointerDown}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              openWorktreeCreateSessionComposer(worktree)
            }}
          >
            <Plus className="size-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {createLabel}
        </TooltipContent>
      </Tooltip>
    </>
  )
})
