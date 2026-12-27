import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  DotsThree as MoreHorizontal,
  Pencil,
  Terminal as SquareTerminal,
  Trash as Trash2,
  X
} from '@phosphor-icons/react'
import { useAppStore } from '@/store/index'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { agentAttentionTurnAt } from '@/attention/agent-attention-acknowledgement'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { useAgentRowConversationNaming } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import { useClaudeAgentRowView } from '@/components/dashboard/rows/use-claude-agent-row-view'
import { ForkMarkedName } from '@/components/native-chat/fork/ForkMarkedName'
import { closeTerminalTab } from '@/components/terminal/tab-lifecycle/terminal-tab-actions'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { viewClaudeAgentFromRow } from '@/lib/agent-session/navigation/claude-agent-row-view'
import {
  workspaceTabById,
  workspaceTabs
} from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { cn } from '@/lib/class-names'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { getAgentRowPrimaryText } from '../../../../../../shared/agent-status/presentation/agent-row-primary-text'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { useFocusedAgentPaneKey } from '../../workspace-card/activity/focused-agent-row-highlight'
import { activateWorktreeAgentPane } from '../../workspace-card/activity/use-worktree-agent-activation'
import { useProjectSessionRows } from './use-project-session-rows'

const ProjectSessionRow = React.memo(function ProjectSessionRow({
  row,
  revealHighlight,
  onDeleteChat
}: {
  row: DashboardAgentRow
  revealHighlight: boolean
  onDeleteChat: ReturnType<typeof useDeleteOrcaChat>
}) {
  const t = useTranslate()
  const worktreeId = row.tab.worktreeId
  const focusedPaneKey = useFocusedAgentPaneKey(worktreeId)
  const view = useClaudeAgentRowView(row)
  const highlighted = view ? view.current && view.focused : row.paneKey === focusedPaneKey
  const acknowledgedAt = useAppStoreEntry('acknowledgedAgentsByPaneKey', row.paneKey) ?? 0
  const isUnvisited = row.rowSource === 'live' && acknowledgedAt < agentAttentionTurnAt(row.entry)
  const structuredTab = useAppStoreEntry('unifiedTabsByWorktree', worktreeId, (tabs) => {
    const tab = workspaceTabById(tabs, row.tab.id)
    return tab?.contentType === 'agent-session' ? tab : undefined
  })
  const { name: conversationName, forked } = useAgentRowConversationNaming(row)
  const promptText = getAgentRowPrimaryText(row.entry)
  const primaryTitle = conversationName ?? promptText
  // Prototype-style rows carry a muted snippet beneath the title: the prompt behind a generated name.
  const summary =
    conversationName && promptText && promptText !== conversationName
      ? promptText.replace(/\s+/g, ' ').trim()
      : null

  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(primaryTitle)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) {
      setDraftTitle(primaryTitle)
    }
  }, [editing, primaryTitle])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commitRename = (): void => {
    const trimmed = draftTitle.trim()
    setEditing(false)
    if (!trimmed || trimmed === primaryTitle) {
      setDraftTitle(primaryTitle)
      return
    }
    useAppStore.getState().setTabCustomTitle(row.tab.id, trimmed)
  }

  const activateSession = useCallback(() => {
    activateWorktreeAgentPane(
      worktreeId,
      row.tab.id,
      row.activationPaneKey ?? row.paneKey,
      undefined,
      {
        revealInSidebar: false
      }
    )
    void viewClaudeAgentFromRow(row)
  }, [row, worktreeId])

  const handleActivate = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation()
      activateSession()
    },
    [activateSession]
  )

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) {
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        event.stopPropagation()
        activateSession()
      }
    },
    [activateSession]
  )

  const handleCloseSession = useCallback(() => {
    const state = useAppStore.getState()
    if (structuredTab) {
      state.closeUnifiedTab(structuredTab.id)
      return
    }
    const matching = (workspaceTabs(state.unifiedTabsByWorktree, worktreeId) ?? []).find(
      (tab) => tab.id === row.tab.id || tab.entityId === row.tab.id
    )
    if (matching?.contentType === 'agent-session') {
      state.closeUnifiedTab(matching.id)
      return
    }
    closeTerminalTab(matching?.entityId ?? row.tab.id, { reason: 'user' })
  }, [row.tab.id, structuredTab, worktreeId])

  const handleDeleteSession = useCallback(async () => {
    if (!structuredTab) {
      handleCloseSession()
      return
    }
    const state = useAppStore.getState()
    const hostId = structuredAgentSessionOwnerForTab(state, structuredTab) ?? 'local'
    const deleted = await onDeleteChat({ hostId, sessionId: structuredTab.entityId })
    if (deleted) {
      useAppStore.getState().closeUnifiedTab(structuredTab.id)
    }
  }, [handleCloseSession, onDeleteChat, structuredTab])

  const handleOpenTerminalInWorktree = useCallback(() => {
    const state = useAppStore.getState()
    state.setActiveView('terminal')
    activateAndRevealWorktree(worktreeId, { providesInitialSurface: true })
    state.createTab(worktreeId)
  }, [worktreeId])

  if (editing) {
    return (
      <div
        className="flex h-8 items-center gap-1.5 rounded-lg bg-worktree-sidebar-accent px-2.5"
        onClick={(event) => event.stopPropagation()}
      >
        <Input
          ref={inputRef}
          density="compact"
          value={draftTitle}
          onChange={(event) => setDraftTitle(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === 'Enter') {
              event.preventDefault()
              commitRename()
            } else if (event.key === 'Escape') {
              event.preventDefault()
              setEditing(false)
              setDraftTitle(primaryTitle)
            }
          }}
          onBlur={commitRename}
          className="h-6 flex-1"
        />
      </div>
    )
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          role="listitem"
          tabIndex={0}
          data-workspace-agent-row=""
          data-focused-agent-pane={highlighted ? 'true' : undefined}
          data-scroll-reveal-highlight={revealHighlight && highlighted ? 'true' : undefined}
          aria-current={highlighted ? 'true' : undefined}
          title={primaryTitle}
          onClick={handleActivate}
          onKeyDown={handleKeyDown}
          onPointerDown={(event) => event.stopPropagation()}
          className={cn(
            'group/session-row flex min-w-0 cursor-pointer items-start gap-1 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 ease-swift select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring motion-reduce:transition-none',
            highlighted
              ? 'bg-worktree-sidebar-selected text-worktree-sidebar-foreground'
              : 'text-worktree-sidebar-foreground/80 hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground',
            revealHighlight && highlighted && 'scroll-to-current-workspace-reveal-highlight'
          )}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              className={cn(
                'min-w-0 truncate',
                isUnvisited ? 'font-semibold text-foreground' : 'font-normal',
                highlighted && 'font-medium text-foreground'
              )}
            >
              {forked && conversationName ? <ForkMarkedName name={primaryTitle} /> : primaryTitle}
            </span>
            {summary ? (
              <span className="min-w-0 truncate text-xs text-muted-foreground">{summary}</span>
            ) : null}
          </div>
          {isUnvisited ? (
            <span
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary can-hover:group-hover/session-row:hidden can-hover:group-focus-within/session-row:hidden"
              role="img"
              aria-label={t('sidebar.projectSessions.unread', 'Unread')}
            />
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                className="mt-0.5 hidden size-6 shrink-0 can-hover:group-hover/session-row:flex can-hover:group-focus-within/session-row:flex data-[state=open]:flex"
                title={t('sidebar.projectSessions.moreOptions', 'More options')}
                aria-label={t('sidebar.projectSessions.moreOptions', 'More options')}
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48" align="end" side="bottom">
              <DropdownMenuItem onSelect={() => setEditing(true)}>
                <Pencil className="size-3.5" />
                {t('sidebar.projectSessions.renameSession', 'Rename session')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleOpenTerminalInWorktree}>
                <SquareTerminal className="size-3.5" />
                {t('sidebar.projectSessions.openTerminalInDir', 'Open terminal in directory')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={handleCloseSession}>
                <X className="size-3.5" />
                {t('sidebar.projectSessions.closeSession', 'Close session')}
              </DropdownMenuItem>
              {structuredTab ? (
                <DropdownMenuItem variant="destructive" onSelect={() => void handleDeleteSession()}>
                  <Trash2 className="size-3.5" />
                  {t('sidebar.projectSessions.deleteSession', 'Delete session')}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem onSelect={() => setEditing(true)}>
          <Pencil className="size-3.5" />
          {t('sidebar.projectSessions.renameSession', 'Rename session')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={handleOpenTerminalInWorktree}>
          <SquareTerminal className="size-3.5" />
          {t('sidebar.projectSessions.openTerminalInDir', 'Open terminal in directory')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={handleCloseSession}>
          <X className="size-3.5" />
          {t('sidebar.projectSessions.closeSession', 'Close session')}
        </ContextMenuItem>
        {structuredTab ? (
          <ContextMenuItem variant="destructive" onSelect={() => void handleDeleteSession()}>
            <Trash2 className="size-3.5" />
            {t('sidebar.projectSessions.deleteSession', 'Delete session')}
          </ContextMenuItem>
        ) : null}
      </ContextMenuContent>
    </ContextMenu>
  )
})

export const ProjectSessionList = React.memo(function ProjectSessionList({
  worktrees,
  revealHighlight = false
}: {
  worktrees: readonly Worktree[]
  revealHighlight?: boolean
}) {
  const t = useTranslate()
  const rows = useProjectSessionRows(worktrees)
  const deleteOrcaChat = useDeleteOrcaChat()
  const listRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = listRef.current
    if (!element) {
      return
    }
    const shouldHighlightFallback =
      revealHighlight &&
      rows.length > 0 &&
      element.querySelector('[data-workspace-agent-row][data-focused-agent-pane="true"]') === null
    element.classList.toggle(
      'scroll-to-current-workspace-reveal-highlight',
      shouldHighlightFallback
    )
    return () => {
      element.classList.remove('scroll-to-current-workspace-reveal-highlight')
    }
  }, [revealHighlight, rows])
  if (rows.length === 0) {
    return (
      <div
        className={cn(
          'mx-1 my-0.5 rounded-md px-2 py-1 text-2xs text-muted-foreground',
          revealHighlight && 'scroll-to-current-workspace-reveal-highlight'
        )}
      >
        {t('sidebar.projectSessions.empty', 'No sessions yet')}
      </div>
    )
  }
  return (
    <div ref={listRef} className="flex flex-col gap-0.5 rounded-md py-0.5 pr-1.5 pl-1" role="list">
      {rows.map((row) => (
        <ProjectSessionRow
          key={row.paneKey}
          row={row}
          revealHighlight={revealHighlight}
          onDeleteChat={deleteOrcaChat}
        />
      ))}
    </div>
  )
})
