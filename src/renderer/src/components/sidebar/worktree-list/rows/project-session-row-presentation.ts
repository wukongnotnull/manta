import { agentStateLabel } from '@/components/agent/status/AgentStateDot'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { Translate } from '@/i18n/use-translate'
import { basename } from '@/lib/path'
import { getActivityThreadStatusPreview } from '@/lib/workspace/activity/activity-thread-display'
import { resolveWorktreeBranchLabel } from '@/lib/workspace/display/worktree-default-display-name'
import type { AgentDotState } from '../../../../../../shared/agent-dot-state'
import { agentRowDisplayDotState } from '../../../../../../shared/agent-row-dot-state'
import { agentListStatusNeedsYou } from '../../../../../../shared/agent-status/presentation/agent-list-status'
import { formatAgentTypeLabel } from '../../../../../../shared/agent-status/presentation/agent-type-label'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { sessionRowStatus, type SessionRowStatus } from './session-row-status'

export type ProjectSessionRowPresentation = {
  statusSummary: string | null
  needsAttention: boolean
  isRunning: boolean
  backgroundCommandLabel: string | null
  agentLabel: string
  worktreeName: string | null
  branchName: string | null
  isFolderWorkspace: boolean
}

const MIDDLE_TRUNCATE_MIN_COLS = 12
const MIDDLE_TRUNCATE_TAIL_COLS = 7

export function resolveProjectSessionPrimaryTitle({
  conversationName,
  promptText,
  agentType
}: {
  conversationName: string | null
  promptText: string
  agentType: Parameters<typeof formatAgentTypeLabel>[0]
}): string {
  const named = conversationName?.trim()
  if (named) {
    return named
  }
  const prompt = promptText.trim()
  if (prompt) {
    return prompt
  }
  return formatAgentTypeLabel(agentType)
}

function charDisplayColumns(char: string): number {
  const codePoint = char.codePointAt(0) ?? 0
  return codePoint > 0x2e7f ? 2 : 1
}

export function splitMiddleTruncateLabel(label: string): { head: string; tail: string } {
  const chars = Array.from(label)
  let totalCols = 0
  for (const char of chars) {
    totalCols += charDisplayColumns(char)
  }
  if (totalCols <= MIDDLE_TRUNCATE_MIN_COLS) {
    return { head: label, tail: '' }
  }
  let tailCols = 0
  let splitIndex = chars.length
  while (splitIndex > 1 && tailCols < MIDDLE_TRUNCATE_TAIL_COLS) {
    splitIndex -= 1
    tailCols += charDisplayColumns(chars[splitIndex])
  }
  if (splitIndex <= 1) {
    return { head: label, tail: '' }
  }
  return {
    head: chars.slice(0, splitIndex).join(''),
    tail: chars.slice(splitIndex).join('')
  }
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function stripInlineMarkdown(value: string): string {
  return collapseWhitespace(
    value
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(^|\s)[#>*+-]+\s+/g, '$1')
  )
}

function normalizeComparable(value: string): string {
  return collapseWhitespace(value).toLowerCase()
}

function resolveStatusSummary({
  row,
  dotState,
  primaryTitle,
  promptText,
  t
}: {
  row: SessionRowStatus
  dotState: AgentDotState
  primaryTitle: string
  promptText: string
  t: Translate
}): { statusSummary: string | null; needsAttention: boolean } {
  const needsAttention = agentListStatusNeedsYou(dotState)
  const normalizedTitle = normalizeComparable(primaryTitle)

  if (dotState !== 'unverifiable') {
    const previewState =
      dotState === 'monitoring' || row.state === 'idle' || row.state === 'unverifiable'
        ? 'done'
        : row.state
    const rawPreview = getActivityThreadStatusPreview(row.entry, previewState)
    const cleanedPreview = rawPreview ? stripInlineMarkdown(rawPreview) : ''
    if (cleanedPreview && normalizeComparable(cleanedPreview) !== normalizedTitle) {
      return { statusSummary: cleanedPreview, needsAttention }
    }
  }

  if (dotState !== 'done' && dotState !== 'idle') {
    return { statusSummary: agentStateLabel(dotState, t), needsAttention }
  }

  const normalizedPrompt = collapseWhitespace(promptText)
  if (normalizedPrompt && normalizeComparable(normalizedPrompt) !== normalizedTitle) {
    return { statusSummary: normalizedPrompt, needsAttention }
  }
  if (!normalizedPrompt) {
    // Session boundaries (start/resume/clear) are idle rather than completed turns.
    const fallbackState =
      dotState === 'done' && row.entry.sessionBoundary === true ? 'idle' : dotState
    return { statusSummary: agentStateLabel(fallbackState, t), needsAttention }
  }

  return { statusSummary: null, needsAttention }
}

function resolveWorktreeSourceMeta(
  worktree: Pick<Worktree, 'repoId' | 'path' | 'displayName' | 'branch'> | undefined,
  isFolderRepo = false
): { worktreeName: string | null; branchName: string | null; isFolderWorkspace: boolean } {
  if (!worktree) {
    return { worktreeName: null, branchName: null, isFolderWorkspace: false }
  }
  const isFolderWorkspace = isFolderRepo || projectGroupIdFromRepoId(worktree.repoId) !== null
  const pathName = typeof worktree.path === 'string' ? basename(worktree.path).trim() : ''
  const displayName = typeof worktree.displayName === 'string' ? worktree.displayName.trim() : ''
  if (isFolderWorkspace) {
    return {
      worktreeName: displayName || pathName || null,
      branchName: null,
      isFolderWorkspace: true
    }
  }
  const branchName = resolveWorktreeBranchLabel(worktree).trim() || null
  return {
    worktreeName: pathName || displayName || null,
    branchName,
    isFolderWorkspace: false
  }
}

export function resolveProjectSessionRowPresentation({
  row,
  worktree,
  isFolderRepo = false,
  primaryTitle,
  promptText,
  t
}: {
  row: DashboardAgentRow
  worktree: Pick<Worktree, 'repoId' | 'path' | 'displayName' | 'branch'> | undefined
  isFolderRepo?: boolean
  primaryTitle: string
  promptText: string
  t: Translate
}): ProjectSessionRowPresentation {
  const status = sessionRowStatus(row)
  const dotState = agentRowDisplayDotState(status)
  const { statusSummary, needsAttention } = resolveStatusSummary({
    row: status,
    dotState,
    primaryTitle,
    promptText,
    t
  })
  const { worktreeName, branchName, isFolderWorkspace } = resolveWorktreeSourceMeta(
    worktree,
    isFolderRepo
  )
  return {
    statusSummary,
    needsAttention,
    isRunning: row.rowSource === 'live' && status.state === 'working',
    backgroundCommandLabel:
      dotState === 'done' &&
      row.rowSource === 'live' &&
      row.state === 'working' &&
      row.entry.backgroundCommandRunning
        ? `${t('components.native-chat.backgroundTasks.command', 'Background command')} · ${t('sidebar.projectSessions.running', 'Running')}`
        : null,
    agentLabel: formatAgentTypeLabel(row.agentType),
    worktreeName,
    branchName,
    isFolderWorkspace
  }
}
