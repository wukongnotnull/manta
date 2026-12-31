import { useEffect, useRef, useState } from 'react'
import {
  DotsThree as MoreHorizontal,
  Rectangle as ExpandPane,
  SquaresFour as ShowAllPanes,
  X
} from '@phosphor-icons/react'
import { useAgentStatusSelector } from '@/runtime/agent-status/use-agent-status'
import { agentAttentionTurnAt } from '@/attention/agent-attention-acknowledgement'
import { SessionRowDropdownMenuItems } from '@/components/sidebar/worktree-list/rows/project-session-row-menu-items'
import { useSessionRowMenuActions } from '@/components/sidebar/worktree-list/rows/use-session-row-menu-actions'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { isImeCompositionKeyDown } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { closeSplitPane, toggleExpandedPane } from '@/lib/workspace/split-view/close-split-pane'
import { focusWorkspacePane } from '@/lib/workspace/split-view/focus-workspace-pane'
import {
  WORKSPACE_SPLIT_KEYS,
  countSplitPanes,
  selectExpandedGroupId
} from '@/lib/workspace/split-view/workspace-split-selectors'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry, useAppStoreFields } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { chatPaneKey } from '../../../../../shared/agent-session/view/structured-agent-session-projection'
import {
  isTerminalLeafId,
  makePaneKey
} from '../../../../../shared/workspace-layout/stable-pane-id'

type PaneProps = { worktreeId: string; groupId: string }

/** A split pane's name with its session menu and close button. */
export function SessionSplitPaneTitle({
  worktreeId,
  groupId,
  tabId,
  title,
  leading
}: PaneProps & { tabId: string; title: string; leading?: React.ReactNode }): React.JSX.Element {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const paneKey = useAppStoreFields(
    ['unifiedTabsByWorktree', 'terminalLayoutsByTabId'],
    (state) => {
      const tab = state.unifiedTabsByWorktree[worktreeId]?.find(
        (entry) => entry.id === tabId || entry.entityId === tabId
      )
      if (tab?.contentType === 'agent-session') {
        return chatPaneKey(tab.entityId)
      }
      const leafId =
        tab?.contentType === 'terminal'
          ? state.terminalLayoutsByTabId[tab.entityId]?.activeLeafId
          : undefined
      return tab && leafId && isTerminalLeafId(leafId) ? makePaneKey(tab.entityId, leafId) : null
    }
  )
  const closeLabel = t('components.sessionSplit.close', 'Close split view')

  return (
    <div className="pane-title-actions flex h-7 min-w-0 items-center gap-px rounded-lg bg-accent/60 pr-0.5 pl-2.5">
      {leading ? <span className="mr-1.5 inline-flex shrink-0 items-center">{leading}</span> : null}
      {editing ? (
        <SplitPaneRenameInput
          title={title}
          onDone={(next) => {
            setEditing(false)
            if (next) {
              appStoreActions.setTabCustomTitle(tabId, next)
            }
          }}
        />
      ) : (
        <h2 className="m-0 max-w-56 min-w-0 truncate text-sm font-medium text-foreground select-none">
          {title}
        </h2>
      )}
      {paneKey ? (
        <SplitPaneMenu
          worktreeId={worktreeId}
          groupId={groupId}
          tabId={tabId}
          paneKey={paneKey}
          title={title}
          onRename={() => setEditing(true)}
        />
      ) : null}
      <Button
        type="button"
        variant="ghost-muted"
        size="icon-xs"
        aria-label={closeLabel}
        title={closeLabel}
        // Closing must not first move the focus into the pane that goes away.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          closeSplitPane(worktreeId, groupId)
        }}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  )
}

function SplitPaneRenameInput({
  title,
  onDone
}: {
  title: string
  onDone: (next: string | null) => void
}): React.JSX.Element {
  const [draft, setDraft] = useState(title)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])
  const trimmed = draft.trim()
  const next = trimmed && trimmed !== title ? trimmed : null
  return (
    <Input
      ref={inputRef}
      density="compact"
      className="h-6 w-48"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => onDone(next)}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (isImeCompositionKeyDown(event)) {
          return
        }
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault()
          onDone(event.key === 'Enter' ? next : null)
        }
      }}
    />
  )
}

function SplitPaneMenu({
  worktreeId,
  groupId,
  tabId,
  paneKey,
  title,
  onRename
}: PaneProps & {
  tabId: string
  paneKey: string
  title: string
  onRename: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const deleteChat = useDeleteOrcaChat()
  const worktreePath = useWorktreeById(worktreeId)?.path
  const attentionAt = useAgentStatusSelector(paneKey, (entry) =>
    entry ? agentAttentionTurnAt(entry) : 0
  )
  const acknowledgedAt = useAppStoreEntry('acknowledgedAgentsByPaneKey', paneKey) ?? 0
  const actions = useSessionRowMenuActions({
    worktreeId,
    worktreePath,
    tabId,
    paneKey,
    title,
    isUnread: acknowledgedAt < attentionAt,
    onRename,
    onActivate: () => focusWorkspacePane(worktreeId, groupId),
    onDeleteChat: deleteChat
  })
  const label = t('sidebar.projectSessions.moreOptions', 'More options')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost-muted" size="icon-xs" aria-label={label} title={label}>
          <MoreHorizontal className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52" align="start" side="bottom">
        <SessionRowDropdownMenuItems actions={actions} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Fills the row with this pane, or brings the hidden ones back. */
export function SessionSplitPaneExpandButton({
  worktreeId,
  groupId
}: PaneProps): React.JSX.Element {
  const t = useTranslate()
  const expanded = useAppStoreFields(
    ['groupsByWorktree', ...WORKSPACE_SPLIT_KEYS],
    (state) => selectExpandedGroupId(state) === groupId
  )
  const paneCount = useAppStoreFields(
    ['groupsByWorktree', ...WORKSPACE_SPLIT_KEYS],
    countSplitPanes
  )
  const showHidden = t('components.sessionSplit.showHidden', 'Show {{hidden}} hidden', {
    hidden: paneCount - 1
  })
  const label = expanded
    ? t('components.sessionSplit.showAll', 'Show all split views')
    : t('components.sessionSplit.expand', 'Expand split view')
  return (
    <Button
      type="button"
      variant="ghost-muted"
      size={expanded ? 'xs' : 'icon-xs'}
      aria-label={expanded ? showHidden : label}
      title={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        toggleExpandedPane(worktreeId, groupId)
      }}
    >
      {expanded ? <ShowAllPanes className="size-3.5" /> : <ExpandPane className="size-3.5" />}
      {expanded ? <span>{showHidden}</span> : null}
    </Button>
  )
}
