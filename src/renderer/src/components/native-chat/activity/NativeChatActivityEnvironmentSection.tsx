import { FileText, Folder, GitBranch, Globe, Laptop } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'

function EnvironmentPlaceholderRow({
  icon,
  label,
  detail,
  emphasized = false,
  mono = false,
  muted = false
}: {
  icon: React.ReactNode
  label: string
  detail?: string
  emphasized?: boolean
  mono?: boolean
  muted?: boolean
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex min-h-5 min-w-0 items-center gap-2 text-footnote',
        muted ? 'text-chat-hint' : 'text-chat-foreground-strong'
      )}
    >
      {icon}
      <span
        className={cn('truncate', emphasized && 'font-medium', mono && 'font-mono text-control-xs')}
      >
        {label}
      </span>
      {detail ? (
        <span className="min-w-0 flex-1 truncate text-control-xs text-chat-hint">· {detail}</span>
      ) : null}
    </div>
  )
}

/** Display-only stand-in for the prototype's Environment rows; actions land with the feature. */
export function NativeChatActivityEnvironmentSection({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const branch =
    typeof worktree?.branch === 'string' && worktree.branch
      ? worktree.branch.replace(/^refs\/heads\//, '')
      : null
  return (
    <div className="flex flex-col gap-2.5 pt-1">
      <EnvironmentPlaceholderRow
        icon={<Laptop className="size-3.5 shrink-0 text-chat-hint" />}
        label={t('components.native-chat.activity.local', 'Local')}
      />
      {worktree ? (
        <EnvironmentPlaceholderRow
          icon={<Folder className="size-3.5 shrink-0 text-chat-hint" />}
          label={worktree.displayName}
          detail={worktree.path}
          emphasized
        />
      ) : null}
      {branch ? (
        <EnvironmentPlaceholderRow
          icon={<GitBranch className="size-3.5 shrink-0 text-chat-hint" />}
          label={branch}
          mono
        />
      ) : null}
      <EnvironmentPlaceholderRow
        icon={<FileText className="size-3.5 shrink-0 text-chat-hint" />}
        label={t('components.native-chat.activity.instructions', 'Instructions')}
        muted
      />
      <EnvironmentPlaceholderRow
        icon={<Globe className="size-3.5 shrink-0 text-chat-hint" />}
        label={t('components.native-chat.activity.memory', 'Memory')}
        muted
      />
    </div>
  )
}
