// The session row's "more" menu, shaped after the prototype's session menu: real Manta
// features wired in, unimplemented slots kept visible but disabled.
import type React from 'react'
import { toast } from 'sonner'
import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { isMacPlatform } from '@/components/native-chat/pane/routing/native-chat-shortcut'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import {
  getWorkspaceFileRevealOwner,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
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
  onOpenInSplit: () => void
  onOpenTerminal: () => void
  onClose: () => void
  onArchive: () => void
  onDelete: () => void
}

type MenuKit = {
  Item: typeof DropdownMenuItem
  Separator: typeof DropdownMenuSeparator
  Shortcut: typeof DropdownMenuShortcut
  Sub: typeof DropdownMenuSub
  SubTrigger: typeof DropdownMenuSubTrigger
  SubContent: typeof DropdownMenuSubContent
}

function markUnreadCopy(actions: SessionRowMenuActions, t: Translate): { label: string } {
  return actions.isUnread
    ? { label: t('sidebar.projectSessions.markRead', 'Mark as read') }
    : { label: t('sidebar.projectSessions.markUnread', 'Mark as unread') }
}

function SessionRowMenuItems({
  actions,
  kit
}: {
  actions: SessionRowMenuActions
  kit: MenuKit
}): React.JSX.Element {
  const t = useTranslate()
  const { Item, Separator, Shortcut, Sub, SubTrigger, SubContent } = kit
  const unread = markUnreadCopy(actions, t)
  const splitShortcutLabel = isMacPlatform()
    ? t('sidebar.projectSessions.openInSplitViewShortcutMac', '⌥ Click')
    : t('sidebar.projectSessions.openInSplitViewShortcutOther', 'Alt+Click')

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
        <SubTrigger>{t('sidebar.projectSessions.openIn', 'Open in')}</SubTrigger>
        <SubContent>
          <Item onSelect={actions.onOpenInSplit}>
            {t('sidebar.projectSessions.openInSplitView', 'Split view')}
            <Shortcut>{splitShortcutLabel}</Shortcut>
          </Item>
          <Item disabled={!actions.unifiedTabId} onSelect={handleOpenInNewWindow}>
            {t('sidebar.projectSessions.openInNewWindow', 'New window')}
          </Item>
          <Separator />
          <Item disabled={!actions.worktreePath} onSelect={handleRevealInFileManager}>
            {t('sidebar.projectSessions.revealInFileManager', 'Finder')}
          </Item>
          <Item onSelect={actions.onOpenTerminal}>
            {t('sidebar.projectSessions.openTerminalInDir', 'Open terminal in directory')}
          </Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item disabled={!actions.unifiedTabId} onSelect={handleTogglePin}>
        {actions.isPinned
          ? t('sidebar.projectSessions.unpinSession', 'Unpin')
          : t('sidebar.projectSessions.pinSession', 'Pin')}
      </Item>
      <Item onSelect={handleToggleUnread}>{unread.label}</Item>
      <Item onSelect={actions.onRename}>
        {t('sidebar.projectSessions.renameSession', 'Rename session')}
      </Item>
      <Separator />
      <Sub>
        <SubTrigger disabled>
          {t('sidebar.projectSessions.moveToSection', 'Move to section')}
        </SubTrigger>
        <SubContent>
          <Item disabled>{t('sidebar.projectSessions.newSection', 'New section')}</Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item disabled>{t('sidebar.projectSessions.forkSession', 'Fork')}</Item>
      <Sub>
        <SubTrigger>{t('sidebar.projectSessions.moreActions', 'More')}</SubTrigger>
        <SubContent>
          <Item onSelect={handleCopySessionId}>
            {t('sidebar.projectSessions.copySessionId', 'Copy session ID')}
          </Item>
          <Item disabled>{t('sidebar.projectSessions.nestUnder', 'Nest under')}</Item>
          <Separator />
          <Item disabled>
            {t('sidebar.projectSessions.keepAwake', 'Keep awake for this session')}
          </Item>
        </SubContent>
      </Sub>
      <Separator />
      <Item onSelect={actions.onClose}>
        {t('sidebar.projectSessions.closeSession', 'Close session')}
      </Item>
      <Item onSelect={actions.onArchive}>
        {t('sidebar.projectSessions.archiveSession', 'Archive')}
      </Item>
      {actions.sessionEntityId ? (
        <Item variant="destructive" onSelect={actions.onDelete}>
          {t('sidebar.projectSessions.deleteSession', 'Delete session')}
        </Item>
      ) : null}
    </>
  )
}

const DROPDOWN_KIT: MenuKit = {
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
  Shortcut: DropdownMenuShortcut,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
  SubContent: DropdownMenuSubContent
}

// Context-menu and dropdown-menu primitives share the same Radix item contract, so the kit
// renders them through the dropdown component types interchangeably.
const CONTEXT_KIT: MenuKit = {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix item contract as DropdownMenuItem.
  Item: ContextMenuItem as unknown as typeof DropdownMenuItem,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix separator contract as DropdownMenuSeparator.
  Separator: ContextMenuSeparator as unknown as typeof DropdownMenuSeparator,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix shortcut contract as DropdownMenuShortcut.
  Shortcut: ContextMenuShortcut as unknown as typeof DropdownMenuShortcut,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix sub contract as DropdownMenuSub.
  Sub: ContextMenuSub as unknown as typeof DropdownMenuSub,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix sub-trigger contract as DropdownMenuSubTrigger.
  SubTrigger: ContextMenuSubTrigger as unknown as typeof DropdownMenuSubTrigger,
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: same Radix sub-content contract as DropdownMenuSubContent.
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
