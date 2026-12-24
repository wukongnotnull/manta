import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GitBranch, Pencil, SquareTerminal, Trash2, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { agentAttentionTurnAt } from '@/attention/agent-attention-acknowledgement'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { AgentStateDot, agentStateLabel } from '@/components/agent/status/AgentStateDot'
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
import { Input } from '@/components/ui/input'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { viewClaudeAgentFromRow } from '@/lib/agent-session/navigation/claude-agent-row-view'
import {
  workspaceTabById,
  workspaceTabs
} from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { cn } from '@/lib/class-names'
import { resolveRowProgramStatus } from '@/lib/program-status/agent-row-presentation'
import { useNow } from '@/lib/window-activity/use-now'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { agentRowDisplayDotState } from '../../../../../../shared/agent-row-dot-state'
import { getAgentRowPrimaryText } from '../../../../../../shared/agent-status/presentation/agent-row-primary-text'
import { formatAgentTypeLabel } from '../../../../../../shared/agent-status/presentation/agent-type-label'
import { parseWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { useFocusedAgentPaneKey } from '../../workspace-card/activity/focused-agent-row-highlight'
import { activateWorktreeAgentPane } from '../../workspace-card/activity/use-worktree-agent-activation'
import { getCompactAgentTimestamp } from '../../workspace-card/activity/worktree-card-compact-agent-row'
import { useProjectSessionRows } from './use-project-session-rows'

const ProjectSessionRow = React.memo(function ProjectSessionRow({
  row,
  now,
  worktreeLabel,
  revealHighlight,
  onDeleteChat
}: {
  row: DashboardAgentRow
  now: number
  worktreeLabel?: string
  revealHighlight: boolean
  onDeleteChat: ReturnType<typeof useDeleteOrcaChat>
}) {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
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
  const { presentation, dotStateOverride } = resolveRowProgramStatus(row)
  const dotState = dotStateOverride ?? agentRowDisplayDotState(row)
  const { name: conversationName, forked } = useAgentRowConversationNaming(row)
  const primaryTitle =
    conversationName ?? getAgentRowPrimaryText(row.entry) ?? agentStateLabel(dotState, t)
  const stamp = getCompactAgentTimestamp(row)
  const shortTime = stamp === null ? null : formatUiShortTimeAgo(stamp, intlLocale, now)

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
        <AgentTypeIcon agentType={row.agentType} size={14} />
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
            'group/session-row flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors duration-150 ease-swift select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring motion-reduce:transition-none',
            highlighted
              ? 'bg-worktree-sidebar-selected text-worktree-sidebar-foreground'
              : 'text-worktree-sidebar-foreground/80 hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground',
            revealHighlight && highlighted && 'scroll-to-current-workspace-reveal-highlight'
          )}
        >
          <AgentStateDot
            state={dotState}
            size="sm"
            tooltipSide="right"
            progress={presentation.progress}
            unread={isUnvisited}
          />
          <span className="inline-flex shrink-0" title={formatAgentTypeLabel(row.agentType)}>
            <AgentTypeIcon agentType={row.agentType} size={14} />
          </span>
          <span
            className={cn(
              'min-w-0 flex-1 truncate',
              isUnvisited ? 'font-semibold text-foreground' : 'font-normal',
              highlighted && 'font-medium text-foreground'
            )}
          >
            {forked && conversationName ? <ForkMarkedName name={primaryTitle} /> : primaryTitle}
          </span>
          {worktreeLabel ? (
            <span
              className="inline-flex max-w-22 shrink-0 items-center gap-0.5 truncate rounded-sm bg-worktree-sidebar-foreground/8 px-1.5 py-0.5 font-mono text-3xs text-muted-foreground"
              title={worktreeLabel}
            >
              <GitBranch className="size-2.5 shrink-0" aria-hidden />
              <span className="truncate">{worktreeLabel}</span>
            </span>
          ) : null}
          {shortTime ? (
            <span className="min-w-6 shrink-0 text-right text-3xs text-muted-foreground tabular-nums can-hover:group-hover/session-row:hidden can-hover:group-focus-within/session-row:hidden">
              {shortTime}
            </span>
          ) : null}
          <div className="flex shrink-0 items-center gap-0.5 can-hover:hidden can-hover:group-hover/session-row:flex can-hover:group-focus-within/session-row:flex">
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              className="size-5"
              title={t('sidebar.projectSessions.renameSession', 'Rename session')}
              aria-label={t('sidebar.projectSessions.renameSession', 'Rename session')}
              onClick={(event) => {
                event.stopPropagation()
                setEditing(true)
              }}
            >
              <Pencil className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              className="size-5"
              title={t('sidebar.projectSessions.closeSession', 'Close session')}
              aria-label={t('sidebar.projectSessions.closeSession', 'Close session')}
              onClick={(event) => {
                event.stopPropagation()
                handleCloseSession()
              }}
            >
              <X className="size-3" />
            </Button>
          </div>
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
  const now = useNow(30_000)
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
  const labelByWorktreeId = useMemo(() => {
    const labels = new Map<string, string>()
    for (const worktree of worktrees) {
      if (!worktree.isMainWorktree && parseWorkspaceKey(worktree.id)?.type !== 'folder') {
        labels.set(worktree.id, worktree.displayName)
      }
    }
    return labels
  }, [worktrees])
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
          now={now}
          worktreeLabel={labelByWorktreeId.get(row.tab.worktreeId)}
          revealHighlight={revealHighlight}
          onDeleteChat={deleteOrcaChat}
        />
      ))}
    </div>
  )
})
