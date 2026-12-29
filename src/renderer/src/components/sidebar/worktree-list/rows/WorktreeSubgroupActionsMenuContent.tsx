import React from 'react'
import { Copy, Pencil, Terminal, Trash, ChatCircle } from '@phosphor-icons/react'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { formatClipboardFilePath } from '@/lib/clipboard/clipboard-file-path'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { getWorktreeRowLocalPathOpenOwner } from '@/lib/workspace/ownership/worktree-row-open-in-owner'
import { useAppStore } from '@/store'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  createWorktreeContextMenuDeleteIntent,
  deferWorktreeContextMenuDeleteIntent
} from '../../workspace-actions/context-menu/worktree-context-menu-delete-intent'
import { getDeleteStateForWorktreeHost } from '../../workspace-actions/deletion/worktree-delete-state-host-match'
import { WorktreeRowOpenInSubMenu } from '../../workspace-actions/open/WorktreeRowOpenInSubMenu'
import { openWorktreeCreateSessionComposer } from './header-create-workspace-target'
import { useCounterLaunchSurface } from '@/components/new-session/counter-launch-surface'
import { stopRepoHeaderMenuEvent } from './header-event-guards'

export function WorktreeSubgroupActionsMenuContent({
  worktree,
  align = 'end',
  sideOffset = 6
}: {
  worktree: Worktree
  align?: 'start' | 'end'
  sideOffset?: number
}): React.JSX.Element {
  const t = useTranslate()
  const repo = useRepoById(worktree.repoId)
  const deleteState = useAppStoreKey('deleteStateByWorktreeId', (states) =>
    getDeleteStateForWorktreeHost(worktree, states)
  )
  const isDeleting = deleteState?.isDeleting ?? false
  const counterSurface = useCounterLaunchSurface()

  const handleCopyPath = (): void => {
    const owner = getWorktreeRowLocalPathOpenOwner(
      useAppStore.getState(),
      worktree,
      repo?.connectionId
    )
    window.api.ui.writeClipboardText(formatClipboardFilePath(worktree.path, owner))
  }

  const handleCopyName = (): void => {
    window.api.ui.writeClipboardText(resolveWorktreeDisplayName(worktree))
  }

  const handleEditDetails = (): void => {
    useAppStore.getState().openModal('edit-meta', {
      worktreeId: worktree.id,
      repoId: worktree.repoId,
      executionHostId: worktree.hostId,
      currentDisplayName: worktree.displayName,
      currentIssue: worktree.linkedIssue,
      currentPR: worktree.linkedPR,
      currentComment: worktree.comment,
      focus: 'displayName'
    })
  }

  const handleDelete = (): void => {
    if (isDeleting || worktree.isMainWorktree) {
      return
    }
    const intent = createWorktreeContextMenuDeleteIntent({
      worktree,
      batchDeleteWorktrees: [],
      isMultiContext: false
    })
    deferWorktreeContextMenuDeleteIntent(intent)
  }

  return (
    <DropdownMenuContent
      align={align}
      side="bottom"
      sideOffset={sideOffset}
      className="min-w-48"
      // Why: Radix portals keep React bubbling through the section header; block menu events from toggling collapse.
      onPointerDown={stopRepoHeaderMenuEvent}
      onMouseDown={stopRepoHeaderMenuEvent}
      onPointerUp={stopRepoHeaderMenuEvent}
      onMouseUp={stopRepoHeaderMenuEvent}
      onClick={stopRepoHeaderMenuEvent}
      onKeyDown={stopRepoHeaderMenuEvent}
    >
      <DropdownMenuItem
        disabled={isDeleting}
        onSelect={() => openWorktreeCreateSessionComposer(worktree, counterSurface)}
      >
        {counterSurface === 'terminal' ? (
          <Terminal className="size-3.5" />
        ) : (
          <ChatCircle className="size-3.5" />
        )}
        {counterSurface === 'terminal'
          ? t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
          : t('sidebar.projectSessions.newChatSession', 'New chat session')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <WorktreeRowOpenInSubMenu
        worktree={worktree}
        connectionId={repo?.connectionId ?? null}
        disabled={isDeleting}
      />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger disabled={isDeleting}>
          <Copy className="size-3.5" />
          {t('auto.components.sidebar.WorktreeContextMenu.copySubmenu', 'Copy')}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuItem onSelect={handleCopyPath}>
            {t('auto.components.sidebar.WorktreeContextMenu.copyPathOption', 'Path')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleCopyName}>
            {t('auto.components.sidebar.WorktreeContextMenu.copyNameOption', 'Worktree Name')}
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem disabled={isDeleting} onSelect={handleEditDetails}>
        <Pencil className="size-3.5" />
        {t('auto.components.sidebar.WorktreeContextMenu.editDetails', 'Edit Details…')}
      </DropdownMenuItem>
      {!worktree.isMainWorktree ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" disabled={isDeleting} onSelect={handleDelete}>
            <Trash className="size-3.5" />
            {t('auto.components.sidebar.WorktreeContextMenu.deleteWorktree', 'Delete Worktree')}
          </DropdownMenuItem>
        </>
      ) : null}
    </DropdownMenuContent>
  )
}
