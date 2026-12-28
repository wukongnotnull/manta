import { agentStateLabel } from '@/components/agent/status/AgentStateDot'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { Translate } from '@/i18n/use-translate'
import { basename } from '@/lib/path'
import { getActivityThreadStatusPreview } from '@/lib/workspace/activity/activity-thread-display'
import { resolveWorktreeBranchLabel } from '@/lib/workspace/display/worktree-default-display-name'
import { agentRowDisplayDotState } from '../../../../../../shared/agent-row-dot-state'
import { agentListStatusNeedsYou } from '../../../../../../shared/agent-status/presentation/agent-list-status'
import { formatAgentTypeLabel } from '../../../../../../shared/agent-status/presentation/agent-type-label'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { Worktree } from '../../../../../../shared/worktree/types'

export type ProjectSessionRowPresentation = {
  statusSummary: string | null
  needsAttention: boolean
  agentLabel: string
  worktreeName: string | null
  branchName: string | null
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
  primaryTitle,
  promptText,
  t
}: {
  row: DashboardAgentRow
  primaryTitle: string
  promptText: string
  t: Translate
}): { statusSummary: string | null; needsAttention: boolean } {
  const dotState = agentRowDisplayDotState(row)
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

  return { statusSummary: null, needsAttention }
}

function resolveWorktreeSourceMeta(
  worktree: Pick<Worktree, 'repoId' | 'path' | 'displayName' | 'branch'> | undefined
): { worktreeName: string | null; branchName: string | null } {
  if (!worktree) {
    return { worktreeName: null, branchName: null }
  }
  const isFolderWorkspace = projectGroupIdFromRepoId(worktree.repoId) !== null
  const pathName = typeof worktree.path === 'string' ? basename(worktree.path).trim() : ''
  const displayName = typeof worktree.displayName === 'string' ? worktree.displayName.trim() : ''
  if (isFolderWorkspace) {
    return {
      worktreeName: displayName || pathName || null,
      branchName: null
    }
  }
  const branchName = resolveWorktreeBranchLabel(worktree).trim() || null
  return {
    worktreeName: pathName || displayName || null,
    branchName
  }
}

export function resolveProjectSessionRowPresentation({
  row,
  worktree,
  primaryTitle,
  promptText,
  t
}: {
  row: DashboardAgentRow
  worktree: Pick<Worktree, 'repoId' | 'path' | 'displayName' | 'branch'> | undefined
  primaryTitle: string
  promptText: string
  t: Translate
}): ProjectSessionRowPresentation {
  const { statusSummary, needsAttention } = resolveStatusSummary({
    row,
    primaryTitle,
    promptText,
    t
  })
  const { worktreeName, branchName } = resolveWorktreeSourceMeta(worktree)
  return {
    statusSummary,
    needsAttention,
    agentLabel: formatAgentTypeLabel(row.agentType),
    worktreeName,
    branchName
  }
}
