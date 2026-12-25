import { useMemo, useRef, useState } from 'react'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import {
  readTypeQuery,
  writeTypeQuery,
  type TypeQueryModel,
  type TypeSituationKey
} from './github-type-query'
import { workItemRepoFullName } from './GitHubInbox'
import { PaginationBar } from '../../PaginationBar'
import { useTranslate } from '@/i18n/use-translate'
import { Search, X, CircleDot } from 'lucide-react'
import { Pill, PillRow, FacetSelect } from './type-situation-controls'
import { TypeRow } from './TypeRow'
import { SortMenu } from './SortMenu'
import { normalizeTaskRepoSelection } from '../../../../../../shared/work-items/task-repo-selection'
import { toast } from 'sonner'
import { shouldSuppressEnterSubmit } from '@/lib/workspace/creation/new-workspace-enter-guard'

type Model = TaskPageComposerActionsModel

function useCommitQuery(model: Model) {
  const {
    setTaskSearchInput,
    setAppliedTaskSearch,
    setActiveTaskPreset,
    setTaskResumeState,
    setTasksFiltering,
    setTaskRefreshNonce,
    filteredDraftResumeRef
  } = model
  return (query: string): void => {
    filteredDraftResumeRef.current = null
    setTaskSearchInput(query)
    setAppliedTaskSearch(query)
    setActiveTaskPreset(null)
    setTaskResumeState({ githubItemsPreset: null, githubItemsQuery: query })
    setTasksFiltering(true)
    setTaskRefreshNonce((current: number) => current + 1)
  }
}

export function GitHubTypeSituation({
  model,
  kind
}: {
  model: Model
  kind: 'issues' | 'prs'
}): React.JSX.Element {
  const t = useTranslate()
  const scope = kind === 'prs' ? 'pr' : 'issue'
  const commit = useCommitQuery(model)
  const applied = model.appliedTaskSearch
  const query = useMemo(() => readTypeQuery(applied), [applied])
  const [text, setText] = useState(query.freeText)
  const inputRef = useRef<HTMLInputElement>(null)

  // An external query change (tab switch, preset) replaces the draft text.
  const [lastApplied, setLastApplied] = useState(applied)
  if (lastApplied !== applied) {
    setLastApplied(applied)
    setText(readTypeQuery(applied).freeText)
  }

  const patch = (next: Partial<TypeQueryModel>): void => {
    commit(writeTypeQuery({ ...query, ...next }, scope))
  }

  const submitText = (value: string): void => {
    const trimmed = value.trim()
    if (trimmed === query.freeText) {
      return
    }
    patch({ freeText: trimmed })
  }

  const situations: { key: TypeSituationKey; label: string }[] = [
    { key: 'all', label: t('auto.components.TaskPage.situation.all', 'All') },
    { key: 'authored', label: t('auto.components.TaskPage.situation.authored', 'Authored by me') },
    { key: 'assigned', label: t('auto.components.TaskPage.situation.assigned', 'Assigned to me') },
    { key: 'involves', label: t('auto.components.TaskPage.situation.involves', 'Involves me') },
    ...(kind === 'prs'
      ? [
          {
            key: 'review' as const,
            label: t('auto.components.TaskPage.situation.review', 'Review requests')
          }
        ]
      : [])
  ]

  const repos = model.taskPickerRepos
  const selection = model.repoSelection
  const allSelected = repos.length > 0 && repos.every((r) => selection.has(r.id))
  const singleSelectedRepo =
    selection.size === 1 ? repos.find((r) => selection.has(r.id)) : undefined

  const selectRepo = (ids: ReadonlySet<string>, persist: string[] | null): void => {
    const normalized = normalizeTaskRepoSelection(model.eligibleRepos, ids)
    model.setRepoSelection(normalized)
    void model.updateSettings({ defaultRepoSelection: persist }).catch(() => {
      toast.error(t('auto.components.TaskPage.dfd72673e7', 'Failed to save project selection.'))
    })
  }

  const vocab = useMemo(() => {
    const items = model.filteredWorkItems
    const authors = [
      ...new Set(items.map((i) => i.author).filter((a): a is string => Boolean(a)))
    ].sort()
    const assignees = [
      ...new Set(items.flatMap((i) => (i.assignees ?? []).map((a) => a.login).filter(Boolean)))
    ].sort()
    const labelCount = new Map<string, number>()
    for (const item of items) {
      for (const label of item.labels) {
        labelCount.set(label, (labelCount.get(label) ?? 0) + 1)
      }
    }
    const labels = [...labelCount.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name)
    return { authors, assignees, labels }
  }, [model.filteredWorkItems])

  const chips: { qual: string; value: string; clear: () => void }[] = [
    ...(query.state !== 'all'
      ? [{ qual: 'is', value: query.state, clear: () => patch({ state: 'all' }) }]
      : []),
    ...(query.author
      ? [{ qual: 'author', value: query.author, clear: () => patch({ author: null }) }]
      : []),
    ...query.labels.map((label) => ({
      qual: 'label',
      value: label,
      clear: () => patch({ labels: query.labels.filter((l) => l !== label) })
    })),
    ...(query.assignee
      ? [{ qual: 'assignee', value: query.assignee, clear: () => patch({ assignee: null }) }]
      : []),
    ...(query.sort ? [{ qual: 'sort', value: query.sort, clear: () => patch({ sort: null }) }] : [])
  ]
  const dirty =
    query.state !== 'open' ||
    query.situation !== 'all' ||
    query.author !== null ||
    query.assignee !== null ||
    query.labels.length > 0 ||
    query.sort !== null ||
    query.freeText.trim() !== '' ||
    !allSelected
  const clearAll = (): void => {
    commit(
      writeTypeQuery(
        {
          state: 'open',
          situation: 'all',
          author: null,
          assignee: null,
          labels: [],
          sort: null,
          freeText: ''
        },
        scope
      )
    )
    if (!allSelected) {
      selectRepo(new Set(repos.map((r) => r.id)), null)
    }
  }

  const items = model.filteredWorkItems
  const multiRepo = new Set(items.map((i) => workItemRepoFullName(i))).size > 1

  return (
    <div className="min-w-0">
      {/* search: inline-token box, GitHub style */}
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div
          className="flex min-w-[min(240px,100%)] flex-1 cursor-text flex-wrap items-center gap-1 rounded-lg border border-border/60 bg-muted/40 px-2 py-[3px] focus-within:border-transparent focus-within:ring-2 focus-within:ring-ring/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              inputRef.current?.focus()
            }
          }}
        >
          <Search className="pointer-events-none mx-0.5 size-3.5 shrink-0 text-muted-foreground" />
          {chips.map((chip) => (
            <span
              key={`${chip.qual}:${chip.value}`}
              className="inline-flex select-none items-center gap-[3px] rounded-full border border-border/60 bg-muted py-[1px] pl-2 pr-1 font-mono text-[11.5px] leading-tight"
            >
              <span className="text-muted-foreground">{chip.qual}:</span>
              <span className="font-medium text-foreground">{chip.value}</span>
              {/* oxlint-disable-next-line manta/shared-controls -- a 10px chip-dismiss control inside an 11.5px filter chip is below every shared icon size. */}
              <button
                type="button"
                aria-label={t('auto.components.TaskPage.search.removeFilter', 'Remove {{chip}}', {
                  chip: `${chip.qual}:${chip.value}`
                })}
                onClick={chip.clear}
                className="flex cursor-pointer items-center border-0 bg-transparent p-[1px] leading-none text-muted-foreground hover:text-foreground"
              >
                <X className="size-2.5" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            className="min-w-[110px] flex-1 border-0 bg-transparent px-0.5 py-[2px] text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
            placeholder={t(
              'auto.components.TaskPage.typeSearch.placeholder',
              'Search title or number'
            )}
            aria-label={t('auto.components.TaskPage.typeSearch.aria', 'Search')}
            value={text}
            onBlur={() => submitText(text)}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') {
                return
              }
              if (
                shouldSuppressEnterSubmit(
                  { isComposing: e.nativeEvent.isComposing, shiftKey: e.shiftKey },
                  false
                )
              ) {
                return
              }
              e.preventDefault()
              submitText(text)
            }}
          />
          {dirty ? (
            // oxlint-disable-next-line manta/shared-controls -- the clear-all control lives inside the filter input row at chip scale, below every shared icon size.
            <button
              type="button"
              aria-label={t('auto.components.TaskPage.typeSearch.clearAll', 'Clear all filters')}
              title={t('auto.components.TaskPage.typeSearch.clearAll', 'Clear all filters')}
              onClick={clearAll}
              className="flex cursor-pointer items-center rounded-full border-0 bg-transparent p-0.5 leading-none text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <PillRow label={t('auto.components.TaskPage.situation.label', 'Relationship')}>
          {situations.map((s) => (
            <Pill
              key={s.key}
              label={s.label}
              active={query.situation === s.key}
              onClick={() => {
                // A facet colliding with the new situation clears so the query stays meaningful.
                const next: Partial<TypeQueryModel> = { situation: s.key }
                if (s.key === 'authored') {
                  next.author = null
                }
                if (s.key === 'assigned') {
                  next.assignee = null
                }
                patch(next)
              }}
            />
          ))}
        </PillRow>
        <PillRow label={t('auto.components.TaskPage.repos.label', 'Repositories')}>
          <Pill
            label={t('auto.components.TaskPage.situation.all', 'All')}
            active={allSelected}
            onClick={() => selectRepo(new Set(repos.map((r) => r.id)), null)}
          />
          {repos.map((repo) => (
            <Pill
              key={repo.id}
              label={repo.displayName}
              active={singleSelectedRepo?.id === repo.id}
              onClick={() => selectRepo(new Set([repo.id]), [repo.id])}
            />
          ))}
        </PillRow>
      </div>

      <div className="mt-2 mb-1 flex flex-wrap items-center gap-3">
        <PillRow label={t('auto.components.TaskPage.state.label', 'State')}>
          <Pill
            label={t('auto.components.TaskPage.state.open', 'Open')}
            active={query.state === 'open'}
            onClick={() => patch({ state: 'open' })}
          />
          <Pill
            label={t('auto.components.TaskPage.state.closed', 'Closed')}
            active={query.state === 'closed'}
            onClick={() => patch({ state: 'closed' })}
          />
        </PillRow>
        <div className="flex-1" />
        <FacetSelect
          label={t('auto.components.TaskPage.facet.author', 'Author')}
          value={query.author}
          options={vocab.authors}
          onSelect={(v) =>
            patch({
              author: v === query.author ? null : v,
              situation: query.situation === 'authored' ? 'all' : query.situation
            })
          }
        />
        <FacetSelect
          label={t('auto.components.TaskPage.facet.label', 'Label')}
          value={query.labels[0] ?? null}
          options={vocab.labels}
          onSelect={(v) => patch({ labels: query.labels.includes(v) ? [] : [v] })}
        />
        <FacetSelect
          label={t('auto.components.TaskPage.facet.assignee', 'Assignee')}
          value={query.assignee}
          options={vocab.assignees}
          onSelect={(v) =>
            patch({
              assignee: v === query.assignee ? null : v,
              situation: query.situation === 'assigned' ? 'all' : query.situation
            })
          }
        />
        <SortMenu sort={query.sort} onPick={(key) => patch({ sort: key })} />
      </div>

      {/* banners: hard error first, then partial failures, both quiet */}
      {model.tasksError ? (
        <div className="border-b border-border px-2 py-3 text-sm text-destructive wrap-anywhere">
          {model.tasksError}
        </div>
      ) : null}
      {!model.tasksError && model.githubUnavailable ? (
        <div
          role="alert"
          className="border-b border-border/50 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          {t(
            'auto.components.TaskPage.75a38d7df8',
            'GitHub data is temporarily unavailable. Its API may be down, rate-limited, or unreachable. Please try again shortly.'
          )}
        </div>
      ) : null}

      {/* rows */}
      {model.showGitHubTaskSkeletons ? (
        <div className="flex flex-col">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2">
              <div className="h-3 w-10 animate-pulse rounded bg-muted/70" />
              <div className="h-3.5 flex-1 animate-pulse rounded bg-muted/70" />
              <div className="h-3 w-16 animate-pulse rounded bg-muted/60" />
            </div>
          ))}
        </div>
      ) : items.length === 0 && !model.tasksError && !model.githubUnavailable ? (
        <div className="flex flex-col items-center gap-1.5 py-14 text-center">
          <CircleDot className="size-5 text-muted-foreground" />
          <div className="text-[13.5px] font-medium text-foreground">
            {kind === 'prs'
              ? t('auto.components.TaskPage.empty.noMatchingPrs', 'No matching pull requests')
              : t('auto.components.TaskPage.empty.noMatchingIssues', 'No matching issues')}
          </div>
          <div className="text-[12.5px] text-muted-foreground">
            {t(
              'auto.components.TaskPage.empty.adjustFilters',
              'Try adjusting the search or filters'
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          {items.map((item) => (
            <TypeRow
              key={`${item.repoId}:${item.repoHostId ?? ''}:${item.id}`}
              item={item}
              showRepo={multiRepo}
              model={model}
            />
          ))}
        </div>
      )}

      {items.length > 0 && !model.showGitHubTaskSkeletons && model.totalPages > 1 ? (
        <PaginationBar
          currentPage={model.currentPage}
          totalPages={model.totalPages}
          loadingTarget={model.loadingTargetPage}
          disabled={model.githubListRevalidating}
          onPageChange={(page) => {
            if (model.pages[page] !== null && model.pages[page] !== undefined) {
              model.setCurrentPage(page)
            } else {
              void model.handleLoadNextPage(page)
            }
          }}
        />
      ) : null}
    </div>
  )
}
