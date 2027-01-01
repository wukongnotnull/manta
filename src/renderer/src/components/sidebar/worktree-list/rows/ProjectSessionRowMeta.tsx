import { Folder, GitBranch, Terminal } from '@phosphor-icons/react'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { WorktreeSplitIcon } from '@/components/icons/WorktreeSplitIcon'
import { cn } from '@/lib/class-names'
import { MiddleTruncatedLabel } from './MiddleTruncatedLabel'
import {
  splitMiddleTruncateLabel,
  type ProjectSessionRowPresentation
} from './project-session-row-presentation'

export function ProjectSessionRowMeta({
  agentType,
  presentation
}: {
  agentType: DashboardAgentRow['agentType']
  presentation: ProjectSessionRowPresentation
}) {
  const { agentLabel, worktreeName, branchName, isFolderWorkspace, backgroundCommandLabel } =
    presentation
  const hasLongWorktree = Boolean(worktreeName && splitMiddleTruncateLabel(worktreeName).tail)
  const hasLongBranch = Boolean(branchName && splitMiddleTruncateLabel(branchName).tail)

  return (
    <div className="flex min-w-0 items-center gap-1.5 pt-0.5 text-3xs leading-3.5 text-muted-foreground">
      <span
        className="inline-flex shrink-0 items-center"
        title={agentLabel}
        aria-label={agentLabel}
      >
        <AgentTypeIcon agentType={agentType} size={10} className="grayscale opacity-70" />
      </span>
      {worktreeName ? (
        <span
          className={cn(
            'inline-flex min-w-0 items-center gap-0.5',
            hasLongBranch && (hasLongWorktree ? 'max-w-[46%]' : 'shrink-0')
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
            hasLongBranch ? 'flex-1' : hasLongWorktree && 'shrink-0'
          )}
          title={branchName}
        >
          <GitBranch className="size-2.5 shrink-0 opacity-75" aria-hidden="true" />
          <MiddleTruncatedLabel text={branchName} />
        </span>
      ) : null}
      {backgroundCommandLabel ? (
        <span
          className="ml-auto inline-flex shrink-0 text-agent-working-text"
          role="img"
          title={backgroundCommandLabel}
          aria-label={backgroundCommandLabel}
        >
          <Terminal className="size-3.5" weight="bold" aria-hidden="true" />
        </span>
      ) : null}
    </div>
  )
}
