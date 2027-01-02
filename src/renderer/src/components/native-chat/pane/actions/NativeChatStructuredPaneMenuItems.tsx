import { useAgentStatus } from '@/runtime/agent-status/use-agent-status'
import {
  CaretDown as PanelBottomClose,
  SidebarSimple as PanelRightClose,
  X
} from '@phosphor-icons/react'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useArchiveSession } from '@/lib/agent-session/archive/use-archive-session'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'
import { NativeChatProviderSessionIdMenuItem } from './NativeChatProviderSessionIdMenuItem'
import { NativeChatCopyOrcaSessionIdMenuItem } from './NativeChatCopyOrcaSessionIdMenuItem'
import { useStructuredChatPaneActions } from './use-structured-chat-pane-actions'
import { chatPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'

export function NativeChatStructuredPaneMenuItems({
  pane,
  leadingSeparator,
  splitShortcutLabels,
  resolveOrcaSessionId
}: {
  pane: { tabId: string; worktreeId: string; groupId: string; sessionId: string }
  leadingSeparator: boolean
  splitShortcutLabels?: { right: string; down: string }
  resolveOrcaSessionId?: () => Promise<string | null>
}): React.JSX.Element {
  const t = useTranslate()
  const actions = useStructuredChatPaneActions(pane.tabId, pane.worktreeId, pane.groupId)
  const closeShortcut = useOptionalShortcutLabel('tab.close')
  // Why: hashing the key inside the selector would rerun it on every store write.
  const paneKey = chatPaneKey(pane.sessionId)
  const onArchive = useArchiveSession({ worktreeId: pane.worktreeId, tabId: pane.tabId, paneKey })
  const providerSessionId = useAgentStatus(paneKey)?.providerSession?.id
  return (
    <>
      {leadingSeparator ? <DropdownMenuSeparator /> : null}
      <DropdownMenuItem onSelect={actions.onSplitRight}>
        <PanelRightClose />
        {t('components.native-chat.splitRight', 'Split Right')}
        <DropdownMenuShortcut>{splitShortcutLabels?.right}</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={actions.onSplitDown}>
        <PanelBottomClose />
        {t('components.native-chat.splitDown', 'Split Down')}
        <DropdownMenuShortcut>{splitShortcutLabels?.down}</DropdownMenuShortcut>
      </DropdownMenuItem>
      {providerSessionId || resolveOrcaSessionId ? (
        <>
          <DropdownMenuSeparator />
          {providerSessionId ? (
            <NativeChatProviderSessionIdMenuItem sessionId={providerSessionId} />
          ) : null}
          {resolveOrcaSessionId ? (
            <NativeChatCopyOrcaSessionIdMenuItem resolveOrcaSessionId={resolveOrcaSessionId} />
          ) : null}
        </>
      ) : null}
      {actions.canArchive ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onArchive}>
            {t('sidebar.projectSessions.archiveSession', 'Archive')}
            {closeShortcut && pane.worktreeId !== FLOATING_TERMINAL_WORKTREE_ID ? (
              <DropdownMenuShortcut>{closeShortcut}</DropdownMenuShortcut>
            ) : null}
          </DropdownMenuItem>
        </>
      ) : actions.canClosePane ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={actions.onClosePane}>
            <X />
            {t('auto.components.terminal.pane.TerminalContextMenu.8c17d6786d', 'Close Pane')}
            {closeShortcut ? <DropdownMenuShortcut>{closeShortcut}</DropdownMenuShortcut> : null}
          </DropdownMenuItem>
        </>
      ) : null}
    </>
  )
}
