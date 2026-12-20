import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'
import { GitBranch, Pencil, SquareTerminal, Trash2, X } from 'lucide-react'
import { useStore } from 'zustand'
import { useAppStore } from '@/store/index'
import { useAppStateView } from '@/store/retained-views/app-state-view'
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
import { compareWorktreeAgentRows } from '../../workspace-card/activity/worktree-agent-row-order'
import { getCompactAgentTimestamp } from '../../workspace-card/activity/worktree-card-compact-agent-row'

const EMPTY_ROWS: readonly DashboardAgentRow[] = []

function useProjectSessionRows(worktrees: readonly Worktree[]): readonly DashboardAgentRow[] {
  const store = useAppStateView()
  const projection = useStore(store, (state) => state.agentStatusByPaneKey.projection)
  const ids = useMemo(() => worktrees.map((worktree) => worktree.id), [worktrees])
  const cache = useRef<{ lists: DashboardAgentRow[][]; rows: readonly DashboardAgentRow[] }>({
    lists: [],
    rows: EMPTY_ROWS
  })
  const subscribe = useCallback(
    (listener: () => void) => {
      const unsubscribes = ids.map((id) => projection.subscribe(`list\0${id}`, listener))
      return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
    },
    [ids, projection]
  )
  const snapshot = useCallback(() => {
    const lists = ids.map((id) => projection.list(id))
    const previous = cache.current
    if (
      lists.length === previous.lists.length &&
      lists.every((list, index) => list === previous.lists[index])
    ) {
      return previous.rows
    }
    const rows = lists
      .flat()
      .filter((row) => (row.lineage?.depth ?? 0) === 0)
      .sort(compareWorktreeAgentRows)
    cache.current = { lists, rows: rows.length > 0 ? rows : EMPTY_ROWS }
    return cache.current.rows
  }, [ids, projection])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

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

  const handleActivate = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation()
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
    },
    [row, worktreeId]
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
        className="flex h-7 items-center gap-1.5 rounded-md bg-worktree-sidebar-accent px-2"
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
          data-workspace-agent-row=""
          data-focused-agent-pane={highlighted ? 'true' : undefined}
          data-scroll-reveal-highlight={revealHighlight && highlighted ? 'true' : undefined}
          aria-current={highlighted ? 'true' : undefined}
          title={primaryTitle}
          onClick={handleActivate}
          onPointerDown={(event) => event.stopPropagation()}
          className={cn(
            'group/session-row flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs transition-colors select-none',
            highlighted
              ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground'
              : 'text-worktree-sidebar-foreground/80 hover:bg-worktree-sidebar-foreground/8',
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
              className="inline-flex max-w-22 shrink-0 items-center gap-0.5 truncate rounded-sm bg-worktree-sidebar-foreground/8 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
              title={worktreeLabel}
            >
              <GitBranch className="size-2.5 shrink-0" aria-hidden />
              <span className="truncate">{worktreeLabel}</span>
            </span>
          ) : null}
          {shortTime ? (
            <span className="min-w-6 shrink-0 text-right text-[10px] text-muted-foreground tabular-nums group-hover/session-row:hidden group-focus-within/session-row:hidden">
              {shortTime}
            </span>
          ) : null}
          <div className="hidden shrink-0 items-center gap-0.5 group-hover/session-row:flex group-focus-within/session-row:flex">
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
          'mx-1 my-0.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground',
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
