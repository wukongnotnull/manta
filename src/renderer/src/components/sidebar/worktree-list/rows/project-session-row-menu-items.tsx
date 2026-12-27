// The session row's "more" menu, shaped after the prototype's session menu: real Manta
// features wired in, unimplemented slots kept visible but disabled.
import type React from 'react'
import {
  AppWindow,
  Archive,
  ArrowSquareOut,
  Bell,
  BellSlash,
  Coffee,
  Copy,
  DotsThree,
  FolderOpen,
  GitFork,
  Pencil,
  PushPin,
  PushPinSlash,
  Rows,
  SplitHorizontal,
  Terminal as SquareTerminal,
  TreeStructure,
  Trash as Trash2,
  X
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { revealInFileManager } from '@/lib/files/os-open/reveal-in-file-manager'
import { getWorkspaceFileRevealOwner } from '@/lib/files/os-open/reveal-in-file-manager'
import { moveTabToNewWindow } from '@/lib/workspace/ownership/tab-window-moves'
import { workspaceRefForRenderer } from '@/lib/workspace/ownership/window-ownership-client'
import { getResolvedExecutionHostIdForWorktree } from '@/lib/workspace/ownership/resolved-worktree-execution-host'
import { useAppStore } from '@/store/index'

export type SessionRowMenuActions = {
  worktreeId: string
  worktreePath: string | undefined
  paneKey: string
  /** The unified tab behind the row; pin/window/delete need it. */
  unifiedTabId: string | undefined
  sessionEntityId: string | undefined
  isPinned: boolean
  isUnread: boolean
  onRename: () => void
  onOpenTerminal: () => void
  onClose: () => void
  onDelete: () => void
}

type MenuKit = {
  Item: typeof DropdownMenuItem
  Separator: typeof DropdownMenuSeparator
  Sub: typeof DropdownMenuSub
  SubTrigger: typeof DropdownMenuSubTrigger
  SubContent: typeof DropdownMenuSubContent
}

function markUnreadCopy(
  actions: SessionRowMenuActions,
  t: Translate
): {
  label: string
  icon: React.JSX.Element
} {
  return actions.isUnread
    ? {
        label: t('sidebar.projectSessions.markRead', 'Mark as read'),
        icon: <BellSlash className="size-3.5" />
      }
    : {
        label: t('sidebar.projectSessions.markUnread', 'Mark as unread'),
        icon: <Bell className="size-3.5" />
      }
}

function SessionRowMenuItems({
  actions,
  kit
}: {
  actions: SessionRowMenuActions
  kit: MenuKit
}): React.JSX.Element {
  const t = useTranslate()
  const { Item, Separator, Sub, SubTrigger, SubContent } = kit
  const unread = markUnreadCopy(actions, t)

  const handleRevealInFileManager = (): void => {
    if (!actions.worktreePath) {
      return
    }
    const state = useAppStore.getState()
    const owner = getWorkspaceFileRevealOwner(state, actions.worktreeId, {})
    void revealInFileManager(actions.worktreePath, owner)
  }

  const handleOpenInNewWindow = (): void => {
    if (!actions.unifiedTabId) {
      return
    }
    const state = useAppStore.getState()
    const hostId = getResolvedExecutionHostIdForWorktree(state, actions.worktreeId)
    if (!hostId) {
      return
    }
    const workspace = workspaceRefForRenderer(actions.worktreeId, hostId)
    const tabId = actions.unifiedTabId
    void moveTabToNewWindow(workspace, tabId).then((result) => {
      if (!result.ok && result.code !== 'commit_failed') {
        toast.error(t('tabWindow.failed', 'Could not move to that window.'))
      }
    })
  }

  const handleTogglePin = (): void => {
    if (!actions.unifiedTabId) {
      return
    }
    const state = useAppStore.getState()
    if (actions.isPinned) {
      state.unpinTab(actions.unifiedTabId)
    } else {
      state.pinTab(actions.unifiedTabId)
    }
  }

  const handleToggleUnread = (): void => {
    const state = useAppStore.getState()
    if (actions.isUnread) {
      state.acknowledgeAgents([actions.paneKey])
    } else {
      state.unacknowledgeAgents([actions.paneKey])
    }
  }

  const handleCopySessionId = (): void => {
    const id = actions.sessionEntityId ?? actions.paneKey
    void navigator.clipboard?.writeText(id).catch(() => {})
    toast.success(t('sidebar.projectSessions.sessionIdCopied', 'Session ID copied'))
  }

  return (
    <>
      <Sub>
        <SubTrigger>
          <ArrowSquareOut className="size-3.5" />
          {t('sidebar.projectSessions.openIn', 'Open in')}
        </SubTrigger>
        <SubContent>
          <Item disabled>
            <SplitHorizontal className="size-3.5" />
            {t('sidebar.projectSessions.openInSplitView', 'Split view')}
          </Item>
          <Item disabled={!actions.unifiedTabId} onSelect={handleOpenInNewWindow}>
            <AppWindow className="size-3.5" />
            {t('sidebar.projectSessions.openInNewWindow', 'New window')}
          </Item>
          <Separator />
          <Item disabled={!actions.worktreePath} onSelect={handleRevealInFileManager}>
            <FolderOpen className="size-3.5" />
            {t('sidebar.projectSessions.revealInFileManager', 'Finder')}
          </Item>
          <Item onSelect={actions.onOpenTerminal}>
            <SquareTerminal className="size-3.5" />
            {t('sidebar.projectSessions.openTerminalInDir', 'Open terminal in directory')}
          </Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item disabled={!actions.unifiedTabId} onSelect={handleTogglePin}>
        {actions.isPinned ? (
          <PushPinSlash className="size-3.5" />
        ) : (
          <PushPin className="size-3.5" />
        )}
        {actions.isPinned
          ? t('sidebar.projectSessions.unpinSession', 'Unpin')
          : t('sidebar.projectSessions.pinSession', 'Pin')}
      </Item>
      <Item onSelect={handleToggleUnread}>
        {unread.icon}
        {unread.label}
      </Item>
      <Item onSelect={actions.onRename}>
        <Pencil className="size-3.5" />
        {t('sidebar.projectSessions.renameSession', 'Rename session')}
      </Item>
      <Separator />
      <Sub>
        <SubTrigger disabled>
          <Rows className="size-3.5" />
          {t('sidebar.projectSessions.moveToSection', 'Move to section')}
        </SubTrigger>
        <SubContent>
          <Item disabled>{t('sidebar.projectSessions.newSection', 'New section')}</Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item disabled>
        <GitFork className="size-3.5" />
        {t('sidebar.projectSessions.forkSession', 'Fork')}
      </Item>
      <Sub>
        <SubTrigger>
          <DotsThree className="size-3.5" />
          {t('sidebar.projectSessions.moreActions', 'More')}
        </SubTrigger>
        <SubContent>
          <Item onSelect={handleCopySessionId}>
            <Copy className="size-3.5" />
            {t('sidebar.projectSessions.copySessionId', 'Copy session ID')}
          </Item>
          <Item disabled>
            <TreeStructure className="size-3.5" />
            {t('sidebar.projectSessions.nestUnder', 'Nest under')}
          </Item>
          <Separator />
          <Item disabled>
            <Coffee className="size-3.5" />
            {t('sidebar.projectSessions.keepAwake', 'Keep awake for this session')}
          </Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item onSelect={actions.onClose}>
        <X className="size-3.5" />
        {t('sidebar.projectSessions.closeSession', 'Close session')}
      </Item>
      <Item disabled>
        <Archive className="size-3.5" />
        {t('sidebar.projectSessions.archiveSession', 'Archive')}
      </Item>
      {actions.sessionEntityId ? (
        <Item variant="destructive" onSelect={actions.onDelete}>
          <Trash2 className="size-3.5" />
          {t('sidebar.projectSessions.deleteSession', 'Delete session')}
        </Item>
      ) : null}
    </>
  )
}

const DROPDOWN_KIT: MenuKit = {
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
  SubContent: DropdownMenuSubContent
}

const CONTEXT_KIT: MenuKit = {
  Item: ContextMenuItem as unknown as typeof DropdownMenuItem,
  Separator: ContextMenuSeparator as unknown as typeof DropdownMenuSeparator,
  Sub: ContextMenuSub as unknown as typeof DropdownMenuSub,
  SubTrigger: ContextMenuSubTrigger as unknown as typeof DropdownMenuSubTrigger,
  SubContent: ContextMenuSubContent as unknown as typeof DropdownMenuSubContent
}

export function SessionRowDropdownMenuItems({
  actions
}: {
  actions: SessionRowMenuActions
}): React.JSX.Element {
  return <SessionRowMenuItems actions={actions} kit={DROPDOWN_KIT} />
}

export function SessionRowContextMenuItems({
  actions
}: {
  actions: SessionRowMenuActions
}): React.JSX.Element {
  return <SessionRowMenuItems actions={actions} kit={CONTEXT_KIT} />
}
