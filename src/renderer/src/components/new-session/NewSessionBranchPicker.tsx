import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  CaretDown as ChevronDown,
  GitBranch,
  MagnifyingGlass as Search
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import {
  branchRefLabel,
  branchRefLabels,
  isUnbornGitHead,
  probedDefaultBranchRef
} from '../../../../shared/git/refs/branch-ref-label'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import { getWorktreeGitIdentityDisplay } from '../../../../shared/worktree/row-display/git-identity-display'
import {
  getRuntimeRepoBaseRefDefault,
  searchRuntimeRepoBaseRefs
} from '@/runtime/source-control/references/runtime-repo-client'
import { isRuntimeRepoRefSearchQueryWithinLimit } from '@/runtime/source-control/references/runtime-repo-search-bounds'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { WorkspaceBranchPicker } from '@/components/right-sidebar/source-control/branches/WorkspaceBranchPicker'
import { recordWorktreeBranchSwitchLanded } from '@/components/right-sidebar/source-control/branches/workspace-branch-switch-status'
import type { NewSessionWorktreeMode } from './new-session-selector-types'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

const TRIGGER_LAYOUT_CLASS = 'min-w-0 max-w-44 shrink justify-start'

export function NewWorktreeBaseBranchPicker({
  repo,
  hostId,
  worktrees,
  baseBranch,
  onSelectBaseBranch
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  baseBranch: string | null
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [defaultRef, setDefaultRef] = useState<string | null>(null)
  const [searchResults, setSearchResults] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false
    void getRuntimeRepoBaseRefDefault(hostId, repo.id)
      .then((result) => {
        if (!cancelled) {
          setDefaultRef(result.defaultBaseRef)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDefaultRef(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [hostId, repo.id])

  useEffect(() => {
    if (!open) {
      return
    }
    const trimmed = query.trim()
    if (!isRuntimeRepoRefSearchQueryWithinLimit(trimmed)) {
      return
    }
    let cancelled = false
    void searchRuntimeRepoBaseRefs(hostId, repo.id, trimmed, 50)
      .then((refs) => {
        if (!cancelled) {
          setSearchResults(refs)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSearchResults([])
        }
      })
    return () => {
      cancelled = true
    }
  }, [hostId, open, query, repo.id])

  const effectiveDefault =
    repo.worktreeBaseRef ?? probedDefaultBranchRef(defaultRef, searchResults) ?? null
  const currentRef = baseBranch ?? effectiveDefault

  const { options, labels } = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    const matchesQuery = (ref: string): boolean =>
      !trimmed || branchRefLabel(ref).toLowerCase().includes(trimmed)
    const merged = new Set<string>()
    if (effectiveDefault && matchesQuery(effectiveDefault)) {
      merged.add(effectiveDefault)
    }
    for (const wt of worktrees) {
      if (isUnbornGitHead(wt.head)) {
        continue
      }
      const normalized = wt.branch.trim().replace(/^refs\/heads\//, '')
      if (normalized) {
        const candidate = searchResults.includes(normalized)
          ? normalized
          : `refs/heads/${normalized}`
        if (matchesQuery(candidate)) {
          merged.add(candidate)
        }
      }
    }
    for (const ref of searchResults) {
      merged.add(ref)
    }
    const list = Array.from(merged)
    const labelMap = branchRefLabels(list)
    list.sort((a, b) => (labelMap.get(a) ?? a).localeCompare(labelMap.get(b) ?? b))
    return { options: list, labels: labelMap }
  }, [effectiveDefault, query, searchResults, worktrees])

  const displayLabel = currentRef
    ? branchRefLabel(currentRef)
    : t('components.newSession.branch.select', 'Select branch')
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({
    open,
    query,
    optionCount: options.length
  })

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setQuery('')
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{displayLabel}</span>
          <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        tone="menu"
        align="start"
        side="top"
        sideOffset={8}
        wheelScroll
        className="w-64 max-w-[calc(100vw-24px)]"
      >
        <div ref={containerRef} onKeyDown={onKeyDown} onPointerMove={onPointerMove} className="p-1">
          <div className="px-2.5 py-1 text-2xs font-medium text-muted-foreground">
            {t('components.newSession.branch.baseBranchHeading', 'Base branch')}
          </div>
          <div className="px-1 pb-1.5">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
                aria-hidden
              />
              <Input
                surface="embedded"
                density="compact"
                inset="leadingIcon"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(
                  'components.newSession.branch.searchPlaceholder',
                  'Search branches…'
                )}
              />
            </div>
          </div>
          <div
            role="listbox"
            aria-label={t('components.newSession.branch.baseBranchHeading', 'Base branch')}
            className="max-h-56 overflow-y-auto scrollbar-sleek"
          >
            {options.length === 0 ? (
              <div className="px-2.5 py-2.5 text-center text-xs text-muted-foreground">
                {t('components.newSession.branch.noMatches', 'No matching branches')}
              </div>
            ) : (
              options.map((ref) => {
                const label = labels.get(ref) ?? branchRefLabel(ref)
                const isSelected =
                  currentRef === ref ||
                  (currentRef !== null && branchRefLabel(currentRef) === label)
                return (
                  <Button
                    key={ref}
                    type="button"
                    variant="picker-item"
                    size="picker-item"
                    role="option"
                    aria-selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onSelectBaseBranch(ref)
                      setOpen(false)
                    }}
                  >
                    <GitBranch className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate font-mono">{label}</span>
                    {isSelected ? (
                      <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
                    ) : null}
                  </Button>
                )
              })
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function LiveCheckoutBranchPicker({
  worktree,
  hostId,
  repoId
}: {
  worktree: Worktree
  hostId: ExecutionHostId
  repoId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const target = useWorktreeGitOwnerTarget(worktree.id, hostId)
  const identity = getWorktreeGitIdentityDisplay({
    branch: worktree.branch,
    head: worktree.head
  })
  const isDirectSsh = parseExecutionHostId(hostId)?.kind === 'ssh'

  const copyValue = useCallback(
    async (value: string | undefined): Promise<void> => {
      if (!value) {
        return
      }
      try {
        await window.api.ui.writeClipboardText(value)
        toast.success(t('components.native-chat.copyMessage.copied', 'Copied'))
      } catch {
        toast.error(t('components.native-chat.composerWorkspace.copyFailed', 'Failed to copy'))
      }
    },
    [t]
  )

  const onLanded = useCallback(
    () => recordWorktreeBranchSwitchLanded(worktree.id, hostId, worktree.path),
    [hostId, worktree.id, worktree.path]
  )

  if (!identity) {
    return null
  }

  const branchLabel =
    identity.kind === 'branch'
      ? identity.branchName
      : t(
          'components.native-chat.composerWorkspace.detachedCommit',
          'Commit {{head}} (not a branch)',
          {
            head: identity.shortHead
          }
        )

  const readOnlyTrigger = (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
          onClick={() =>
            void copyValue(identity.kind === 'branch' ? identity.branchName : worktree.head)
          }
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{branchLabel}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {isDirectSsh
          ? t(
              'components.newSession.branch.directSshReadOnly',
              'Direct SSH does not support in-place branch switching; click to copy'
            )
          : identity.kind === 'detached'
            ? identity.tooltip
            : branchLabel}
      </TooltipContent>
    </Tooltip>
  )

  if (identity.kind !== 'branch' || isDirectSsh || !target) {
    return readOnlyTrigger
  }

  return (
    <WorkspaceBranchPicker
      worktreeId={worktree.id}
      worktreePath={worktree.path}
      hostId={hostId}
      repoId={repoId}
      target={target}
      branch={identity.branchName}
      refreshOnOpen
      side="top"
      onCopyBranch={() => void copyValue(identity.branchName)}
      onLanded={onLanded}
      trigger={
        <Button
          type="button"
          variant="ghost-muted-disclosure"
          size="xs"
          data-new-session-branch-trigger=""
          className={TRIGGER_LAYOUT_CLASS}
          title={identity.branchName}
          aria-label={t('sourceControl.branchPicker.switch', 'Switch branch: {{branch}}', {
            branch: identity.branchName
          })}
        >
          <GitBranch className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate font-mono">{identity.branchName}</span>
          <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden />
        </Button>
      }
    />
  )
}

export function NewSessionBranchPicker({
  repo,
  hostId,
  worktrees,
  targetWorktree,
  worktreeMode,
  baseBranch,
  onSelectBaseBranch
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  targetWorktree: Worktree | null
  worktreeMode: NewSessionWorktreeMode
  baseBranch: string | null
  onSelectBaseBranch: (branch: string) => void
}): React.JSX.Element | null {
  if (worktreeMode.kind === 'new-worktree') {
    return (
      <NewWorktreeBaseBranchPicker
        repo={repo}
        hostId={hostId}
        worktrees={worktrees}
        baseBranch={baseBranch}
        onSelectBaseBranch={onSelectBaseBranch}
      />
    )
  }
  if (!targetWorktree) {
    return null
  }
  return <LiveCheckoutBranchPicker worktree={targetWorktree} hostId={hostId} repoId={repo.id} />
}
