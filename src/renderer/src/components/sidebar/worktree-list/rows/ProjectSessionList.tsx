import React, { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { DotsThree as MoreHorizontal, Folder, GitBranch } from '@phosphor-icons/react'
import { useAppStoreEntry, useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { agentAttentionTurnAt } from '@/attention/agent-attention-acknowledgement'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { useAgentRowConversationNaming } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import { useClaudeAgentRowView } from '@/components/dashboard/rows/use-claude-agent-row-view'
import { ForkMarkedName } from '@/components/native-chat/fork/ForkMarkedName'
import { Button } from '@/components/ui/button'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  SessionRowContextMenuItems,
  SessionRowDropdownMenuItems
} from './project-session-row-menu-items'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { useDeleteOrcaChat } from '@/lib/agent-session/chat-deletion/orca-chat-delete'
import { viewClaudeAgentFromRow } from '@/lib/agent-session/navigation/claude-agent-row-view'
import { cn } from '@/lib/class-names'
import {
  WORKSPACE_SPLIT_KEYS,
  isTabShownInSplit
} from '@/lib/workspace/split-view/workspace-split-selectors'
import { openSessionInSplit } from '@/lib/workspace/split-view/open-session-in-split'
import { getAgentRowPrimaryText } from '../../../../../../shared/agent-status/presentation/agent-row-primary-text'
import { isFolderRepo } from '../../../../../../shared/repository/repo-kind'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { useFocusedAgentPaneKey } from '../../workspace-card/activity/focused-agent-row-highlight'
import { activateWorktreeAgentPane } from '../../workspace-card/activity/use-worktree-agent-activation'
import { MiddleTruncatedLabel } from './MiddleTruncatedLabel'
import {
  resolveProjectSessionPrimaryTitle,
  resolveProjectSessionRowPresentation,
  splitMiddleTruncateLabel
} from './project-session-row-presentation'
import { useProjectSessionRows } from './use-project-session-rows'
import { useSessionRowRename } from './use-session-row-rename'
import { useSessionRowMenuActions } from './use-session-row-menu-actions'
import { selectVisibleProjectSessionRows } from '../listing/active-worktree-collapse-preserve'

const ProjectSessionRow = React.memo(function ProjectSessionRow({
  row,
  revealHighlight,
  worktree,
  isFolderRepo: isNonGitFolderRepo,
  onDeleteChat
}: {
  row: DashboardAgentRow
  revealHighlight: boolean
  worktree: Worktree | undefined
  isFolderRepo: boolean
  onDeleteChat: ReturnType<typeof useDeleteOrcaChat>
}) {
  const t = useTranslate()
  useUiLanguageRevision()
  const worktreeId = row.tab.worktreeId
  const focusedPaneKey = useFocusedAgentPaneKey(worktreeId)
  const view = useClaudeAgentRowView(row)
  const highlighted = view ? view.current && view.focused : row.paneKey === focusedPaneKey
  const acknowledgedAt = useAppStoreEntry('acknowledgedAgentsByPaneKey', row.paneKey) ?? 0
  const isUnvisited = row.rowSource === 'live' && acknowledgedAt < agentAttentionTurnAt(row.entry)
  const isRunning = row.rowSource === 'live' && row.state === 'working'
  // A split pane shows it beside the focused one.
  const shownInSplit = useAppStoreFields(
    ['unifiedTabsByWorktree', 'groupsByWorktree', ...WORKSPACE_SPLIT_KEYS],
    (state) => isTabShownInSplit(state, worktreeId, row.tab.id)
  )
  const { name: conversationName, forked } = useAgentRowConversationNaming(row)
  const promptText = getAgentRowPrimaryText(row.entry)
  const primaryTitle = resolveProjectSessionPrimaryTitle({
    conversationName,
    promptText,
    agentType: row.agentType
  })
  const { statusSummary, needsAttention, agentLabel, worktreeName, branchName, isFolderWorkspace } =
    resolveProjectSessionRowPresentation({
      row,
      worktree,
      isFolderRepo: isNonGitFolderRepo,
      primaryTitle,
      promptText,
      t
    })
  const hasLongWorktree = Boolean(worktreeName && splitMiddleTruncateLabel(worktreeName).tail)
  const hasLongBranch = Boolean(branchName && splitMiddleTruncateLabel(branchName).tail)

  const { editing, setEditing, draftTitle, setDraftTitle, inputRef, commitRename, cancelRename } =
    useSessionRowRename(primaryTitle, row.tab.id)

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

  const openInSplit = useCallback(() => {
    openSessionInSplit({ worktreeId, tabId: row.tab.id, activate: activateSession })
  }, [activateSession, row.tab.id, worktreeId])

  const handleActivate = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation()
      if (event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
        openInSplit()
        return
      }
      activateSession()
    },
    [activateSession, openInSplit]
  )

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) {
        return
      }
      if (
        event.altKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        event.key === 'Enter'
      ) {
        event.preventDefault()
        event.stopPropagation()
        openInSplit()
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        event.stopPropagation()
        activateSession()
      }
    },
    [activateSession, openInSplit]
  )

  const menuActions = useSessionRowMenuActions({
    worktreeId,
    worktreePath: worktree?.path,
    tabId: row.tab.id,
    paneKey: row.paneKey,
    isUnread: isUnvisited,
    title: primaryTitle,
    workspaceName: [worktreeName, branchName].filter(Boolean).join(' · '),
    onRename: () => setEditing(true),
    onActivate: activateSession,
    onDeleteChat
  })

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
              cancelRename()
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
          data-split-open={shownInSplit && !highlighted ? 'true' : undefined}
          data-scroll-reveal-highlight={revealHighlight && highlighted ? 'true' : undefined}
          aria-current={highlighted ? 'true' : undefined}
          title={primaryTitle}
          onClick={handleActivate}
          onKeyDown={handleKeyDown}
          onPointerDown={(event) => event.stopPropagation()}
          className={cn(
            'group/session-row relative flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 ease-swift select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring motion-reduce:transition-none',
            highlighted
              ? 'bg-worktree-sidebar-selected text-worktree-sidebar-foreground [--session-row-surface:var(--worktree-sidebar-active,color-mix(in_srgb,var(--worktree-sidebar-foreground)_var(--sidebar-selection-mix),var(--worktree-sidebar)))]'
              : shownInSplit
                ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground [--session-row-surface:var(--worktree-sidebar-accent)]'
                : 'text-worktree-sidebar-foreground/80 [--session-row-surface:var(--worktree-sidebar)] hover:bg-worktree-sidebar-accent hover:text-worktree-sidebar-accent-foreground hover:[--session-row-surface:var(--worktree-sidebar-accent)]',
            shownInSplit && highlighted && 'shadow-[inset_1px_0_0_var(--primary)]',
            revealHighlight && highlighted && 'scroll-to-current-workspace-reveal-highlight'
          )}
        >
          <span
            className={cn(
              'min-w-0 truncate leading-5',
              isUnvisited ? 'font-semibold text-foreground' : 'font-normal',
              highlighted && 'font-medium text-foreground'
            )}
          >
            {forked && conversationName ? <ForkMarkedName name={primaryTitle} /> : primaryTitle}
          </span>
          {statusSummary ? (
            <span
              className={cn(
                'min-w-0 truncate text-xs leading-4',
                needsAttention ? 'text-agent-question-text' : 'text-muted-foreground'
              )}
              title={statusSummary}
            >
              {statusSummary}
            </span>
          ) : null}
          <div className="flex min-w-0 items-center gap-1.5 pt-0.5 text-3xs leading-3.5 text-muted-foreground">
            <span
              className="inline-flex shrink-0 items-center"
              title={agentLabel}
              aria-label={agentLabel}
            >
              <AgentTypeIcon agentType={row.agentType} size={10} className="grayscale opacity-70" />
            </span>
            {worktreeName ? (
              <span
                className={cn(
                  'inline-flex min-w-0 items-center gap-0.5',
                  hasLongWorktree ? (hasLongBranch ? 'max-w-[46%] shrink' : 'shrink') : 'shrink-0'
                )}
                title={worktreeName}
              >
                {isFolderWorkspace ? (
                  <Folder className="size-2.5 shrink-0 opacity-75" aria-hidden="true" />
                ) : (
                  <WorktreeSplitIcon className="size-2.5 shrink-0 opacity-75" />
                )}
                <MiddleTruncatedLabel text={worktreeName} />
              </span>
            ) : null}
            {branchName ? (
              <span
                className={cn(
                  'inline-flex min-w-0 items-center gap-0.5',
                  hasLongBranch ? 'flex-1' : 'shrink-0'
                )}
                title={branchName}
              >
                <GitBranch className="size-2.5 shrink-0 opacity-75" aria-hidden="true" />
                <MiddleTruncatedLabel text={branchName} />
              </span>
            ) : null}
          </div>
          {isRunning || isUnvisited ? (
            <span className="pointer-events-none absolute top-1.5 right-1.5 z-10 flex h-6 items-center bg-linear-to-l from-[var(--session-row-surface)] via-[var(--session-row-surface)] via-60% to-transparent pl-3 pr-1 can-hover:group-hover/session-row:hidden can-hover:group-focus-within/session-row:hidden can-hover:group-has-[[data-state=open]]/session-row:hidden">
              {isRunning ? (
                <span
                  className="status-dot shrink-0"
                  data-kind="clay"
                  role="img"
                  aria-label={t('sidebar.projectSessions.running', 'Running')}
                  title={t('sidebar.projectSessions.running', 'Running')}
                />
              ) : (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-primary"
                  role="img"
                  aria-label={t('sidebar.projectSessions.unread', 'Unread')}
                />
              )}
            </span>
          ) : null}
          <div className="pointer-events-none absolute top-1.5 right-1.5 z-10 hidden h-6 items-center bg-linear-to-l from-[var(--session-row-surface)] via-[var(--session-row-surface)] via-70% to-transparent pl-4 can-hover:group-hover/session-row:flex can-hover:group-focus-within/session-row:flex has-[[data-state=open]]:flex">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs"
                  className="pointer-events-auto size-6 shrink-0"
                  title={t('sidebar.projectSessions.moreOptions', 'More options')}
                  aria-label={t('sidebar.projectSessions.moreOptions', 'More options')}
                  onClick={(event) => event.stopPropagation()}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <MoreHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-52" align="end" side="bottom">
                <SessionRowDropdownMenuItems actions={menuActions} />
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <SessionRowContextMenuItems actions={menuActions} />
      </ContextMenuContent>
    </ContextMenu>
  )
})

export const ProjectSessionList = React.memo(function ProjectSessionList({
  worktrees,
  paneKeys,
  revealHighlight = false,
  preserveFocusedSessionOnly = false
}: {
  worktrees: readonly Worktree[]
  paneKeys?: readonly string[]
  revealHighlight?: boolean
  preserveFocusedSessionOnly?: boolean
}) {
  const t = useTranslate()
  const allRows = useProjectSessionRows(worktrees, paneKeys)
  // Why: inside a collapsed-but-preserved group only the open session card stays visible.
  const focusedPaneKey = useFocusedAgentPaneKey(
    preserveFocusedSessionOnly && worktrees.length > 0 ? worktrees[0].id : ''
  )
  const rows = useMemo(
    () => selectVisibleProjectSessionRows(allRows, preserveFocusedSessionOnly, focusedPaneKey),
    [allRows, preserveFocusedSessionOnly, focusedPaneKey]
  )
  const repos = useAppStoreKey('repos')
  const folderRepoIds = useMemo(
    () => new Set(repos.filter(isFolderRepo).map((repo) => repo.id)),
    [repos]
  )
  const worktreeById = new Map(worktrees.map((worktree) => [worktree.id, worktree]))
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
    if (preserveFocusedSessionOnly) {
      return null
    }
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
      {rows.map((row) => {
        const worktree = worktreeById.get(row.tab.worktreeId)
        return (
          <ProjectSessionRow
            key={row.paneKey}
            row={row}
            revealHighlight={revealHighlight}
            worktree={worktree}
            isFolderRepo={Boolean(worktree && folderRepoIds.has(worktree.repoId))}
            onDeleteChat={deleteOrcaChat}
          />
        )
      })}
    </div>
  )
})
