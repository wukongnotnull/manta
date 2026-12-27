import { useEffect, useMemo, useState } from 'react'
import { Check, GitBranch, MagnifyingGlass as Search } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import {
  branchRefLabel,
  branchRefLabels,
  isUnbornGitHead,
  probedDefaultBranchRef
} from '../../../../shared/git/refs/branch-ref-label'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import {
  getRuntimeRepoBaseRefDefault,
  searchRuntimeRepoBaseRefs
} from '@/runtime/source-control/references/runtime-repo-client'
import { isRuntimeRepoRefSearchQueryWithinLimit } from '@/runtime/source-control/references/runtime-repo-search-bounds'

export type NewWorktreeBaseBranchOptions = {
  query: string
  setQuery: (query: string) => void
  options: readonly string[]
  labels: ReadonlyMap<string, string>
  currentRef: string | null
}

export function useNewWorktreeBaseBranchOptions({
  repo,
  hostId,
  worktrees,
  baseBranch,
  open
}: {
  repo: Repo
  hostId: ExecutionHostId
  worktrees: readonly Worktree[]
  baseBranch: string | null
  open: boolean
}): NewWorktreeBaseBranchOptions {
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

  return { query, setQuery, options, labels, currentRef }
}

export function NewWorktreeBaseBranchListbox({
  branches,
  showSelection = true,
  onSelect
}: {
  branches: NewWorktreeBaseBranchOptions
  showSelection?: boolean
  onSelect: (ref: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const { query, setQuery, options, labels, currentRef } = branches
  return (
    <>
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
            placeholder={t('components.newSession.branch.searchPlaceholder', 'Search branches…')}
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
              showSelection &&
              (currentRef === ref || (currentRef !== null && branchRefLabel(currentRef) === label))
            return (
              <Button
                key={ref}
                type="button"
                variant="picker-item"
                size="picker-item"
                role="option"
                aria-selected={isSelected}
                aria-pressed={isSelected}
                onClick={() => onSelect(ref)}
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
    </>
  )
}
