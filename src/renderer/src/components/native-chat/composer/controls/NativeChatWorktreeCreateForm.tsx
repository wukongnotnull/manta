import { useEffect, useState } from 'react'
import { GitBranch } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { listRuntimeGitBranches } from '@/runtime/source-control/git/runtime-git-branch-client'
import { useTranslate } from '@/i18n/use-translate'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

function stripRefsHeads(branch: string | undefined): string {
  if (!branch) {
    return ''
  }
  return branch.replace(/^refs\/heads\//, '')
}

export function NativeChatWorktreeCreateForm({
  worktreeId,
  worktreePath,
  hostId,
  currentBranch,
  onCancel,
  onSubmit
}: {
  worktreeId: string | undefined
  worktreePath: string | undefined
  hostId: ExecutionHostId | undefined
  currentBranch: string | undefined
  onCancel: () => void
  onSubmit: (values: { name: string; baseBranch?: string }) => void
}): React.JSX.Element {
  const t = useTranslate()
  const initialBranch = stripRefsHeads(currentBranch)
  const [name, setName] = useState('')
  const [baseBranch, setBaseBranch] = useState(initialBranch)
  const [branches, setBranches] = useState<readonly string[]>(initialBranch ? [initialBranch] : [])
  const ownerTarget = useWorktreeGitOwnerTarget(worktreeId ?? '', hostId ?? 'local')

  useEffect(() => {
    if (!ownerTarget || !worktreeId || !worktreePath) {
      return
    }
    let cancelled = false
    void listRuntimeGitBranches({ target: ownerTarget, worktreeId, worktreePath })
      .then((result) => {
        if (cancelled) {
          return
        }
        const loaded = result.branches
          .map((item) => stripRefsHeads(item))
          .filter((item) => item.length > 0)
        const merged = Array.from(new Set([...(initialBranch ? [initialBranch] : []), ...loaded]))
        if (merged.length > 0) {
          setBranches(merged)
          if (!baseBranch && merged[0]) {
            setBaseBranch(merged[0])
          }
        }
      })
      .catch(() => {
        // Keep current branch fallback when local branch discovery is unavailable.
      })
    return () => {
      cancelled = true
    }
  }, [baseBranch, initialBranch, ownerTarget, worktreeId, worktreePath])

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault()
    onSubmit({ name, baseBranch: baseBranch.trim() || undefined })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-b border-border/60 bg-muted/30 px-2.5 py-2"
    >
      <div className="flex flex-col gap-1">
        <label className="text-2xs font-medium text-muted-foreground">
          {t('components.native-chat.worktreeMenu.nameLabel', 'Worktree name')}
        </label>
        <Input
          autoFocus
          density="compact"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              onCancel()
            }
          }}
          placeholder={t(
            'components.native-chat.worktreeMenu.namePlaceholder',
            'Optional — auto-generated if empty'
          )}
        />
      </div>
      {branches.length > 0 ? (
        <div className="flex flex-col gap-1">
          <label className="text-2xs font-medium text-muted-foreground">
            {t('components.native-chat.worktreeMenu.baseBranchLabel', 'Base branch')}
          </label>
          <div className="relative flex items-center">
            <GitBranch
              className="pointer-events-none absolute left-2 size-3 text-muted-foreground"
              aria-hidden
            />
            <select
              value={baseBranch}
              onChange={(event) => setBaseBranch(event.target.value)}
              className="h-7 w-full rounded-md border border-border bg-input/50 pr-2 pl-6 font-mono text-xs text-foreground outline-none focus-visible:border-ring"
            >
              {branches.map((branchName) => (
                <option key={branchName} value={branchName}>
                  {branchName}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}
      <div className="flex items-center justify-end gap-1.5 pt-0.5">
        <Button type="button" variant="ghost" size="xs" onClick={onCancel}>
          {t('components.native-chat.worktreeMenu.cancel', 'Cancel')}
        </Button>
        <Button type="submit" variant="default" size="xs">
          {t('components.native-chat.worktreeMenu.createAndSwitch', 'Create & switch')}
        </Button>
      </div>
    </form>
  )
}
