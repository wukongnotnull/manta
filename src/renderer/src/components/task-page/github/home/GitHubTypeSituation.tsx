import { useCallback, useMemo, useRef, useState } from 'react'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import {
  readTypeQuery,
  writeTypeQuery,
  type TypeQueryModel,
  type TypeSituationKey
} from './github-type-query'
import { workItemRepoFullName } from './GitHubInbox'
import { taskRows, type TaskView } from './task-rows'
import type { useTaskOverview } from './use-task-overview'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { MagnifyingGlass as Search, X } from '@phosphor-icons/react'
import { Pill, PillRow, FacetSelect } from './type-situation-controls'
import { TaskResults } from './TaskResults'
import { SortMenu } from './SortMenu'
import { RepositoryFilters } from './RepositoryFilters'
import { useCommitQuery } from './use-commit-query'
import { Button } from '@/components/ui/button'
import { useTaskSearchDebouncedApply } from '../../use-task-search-debounced-apply'
import { shouldSuppressEnterSubmit } from '@/lib/workspace/creation/new-workspace-enter-guard'

type Model = TaskPageComposerActionsModel

function filterOptions(items: Model['filteredWorkItems']) {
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
}

export function GitHubTypeSituation({
  model,
  kind,
  view,
  update,
  overview
}: {
  view: TaskView
  update: (patch: Partial<TaskView>) => void
  overview: ReturnType<typeof useTaskOverview>
  model: Model
  kind: 'issues' | 'prs'
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const scope = kind === 'prs' ? 'pr' : 'issue'
  const commit = useCommitQuery(model)
  const pages = overview?.pages.length ? overview.pages : undefined
  const selected = pages?.filter(
    (p) => model.repoSelection.has(p.repoId) && p.remote === (view.upstream ? 'upstream' : 'origin')
  )
  const applied = pages && view.search !== undefined ? view.search : model.appliedTaskSearch
  const query = useMemo(() => readTypeQuery(applied), [applied])
  const data = selected ? taskRows(selected, query, view.sort) : null
  const sort = view.sort ? `${view.sort.field}-${view.sort.order}` : query.sort
  const [text, setText] = useState(query.freeText)
  const inputRef = useRef<HTMLInputElement>(null)

  // An external query change (tab switch, preset) replaces the draft text.
  const [lastApplied, setLastApplied] = useState(applied)
  if (lastApplied !== applied) {
    setLastApplied(applied)
    setText(readTypeQuery(applied).freeText)
  }

  const [composing, setComposing] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const patch = useCallback(
    (next: Partial<TypeQueryModel>) => {
      const search = writeTypeQuery({ ...query, ...next }, scope)
      update({
        expanded: false,
        search: pages ? search : undefined,
        ...('sort' in next ? { sort: undefined } : {})
      })
      if (!pages) {
        commit(search)
      }
    },
    [commit, query, scope, update, pages]
  )
  const submitText = useCallback(
    (value: string, force = false) => {
      const trimmed = value.trim()
      if (trimmed === query.freeText) {
        return
      }
      if (!force && /(?:^|\s)(is|author|label|assignee|sort):\S*$/.test(value)) {
        return
      }
      if (/(?:^|\s)(is|author|label|assignee|sort):\S+/.test(trimmed)) {
        const parsed = readTypeQuery(trimmed)
        patch({
          ...(/(?:^|\s)is:(open|closed|merged)\b/.test(trimmed) ? { state: parsed.state } : {}),
          ...(parsed.author ? { author: parsed.author } : {}),
          ...(parsed.assignee ? { assignee: parsed.assignee } : {}),
          ...(parsed.situation !== 'all' ? { situation: parsed.situation } : {}),
          ...(parsed.sort ? { sort: parsed.sort } : {}),
          labels: [...new Set([...query.labels, ...parsed.labels])],
          freeText: parsed.freeText
        })
        setText(parsed.freeText)
        return
      }
      patch({ freeText: trimmed })
    },
    [patch, query]
  )
  useTaskSearchDebouncedApply(text, !composing && !model.dialogWorkItem, submitText)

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

  const selection = model.repoSelection
  const defaultScope = model.resolvedInitialSelection
  const scopeChanged =
    view.upstream ||
    selection.size !== defaultScope.size ||
    [...selection].some((id) => !defaultScope.has(id))
  const filterCount = [
    query.state !== 'open',
    query.situation !== 'all',
    scopeChanged,
    query.author,
    query.assignee,
    sort,
    ...query.labels
  ].filter(Boolean).length

  const pool = data?.pool ?? model.filteredWorkItems
  const vocab = filterOptions(pool)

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
    ...(sort ? [{ qual: 'sort', value: sort, clear: () => patch({ sort: null }) }] : [])
  ]
  const dirty = filterCount > 0 || text.trim() !== '' || query.freeText !== ''
  const clearAll = (): void => {
    update({
      sort: undefined,
      upstream: false,
      expanded: false,
      search: `is:${scope} is:open`
    })
    if (!pages) {
      commit(`is:${scope} is:open`)
    }
    setText('')
    if (scopeChanged) {
      model.setRepoSelection(defaultScope)
    }
  }

  const pending = !overview && model.taskPickerRepos.length > 0
  const all = pending ? [] : (data?.rows ?? (view.upstream ? [] : model.filteredWorkItems))
  const items = data && !view.expanded && !query.freeText ? all.slice(0, 15) : all
  const multiRepo = new Set(pool.map((i) => workItemRepoFullName(i))).size > 1

  return (
    <div className="min-w-0">
      {/* search: inline-token box, GitHub style */}
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div
          className="flex min-w-[min(240px,100%)] flex-1 cursor-text flex-wrap items-center gap-1 rounded-lg bg-control-field px-2 py-[3px] has-[:focus-visible]:shadow-control-focus"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              inputRef.current?.focus()
            }
          }}
        >
          <Search className="pointer-events-none mx-0.5 size-[13px] shrink-0 text-control-placeholder" />
          {chips.map((chip) => (
            <span
              key={`${chip.qual}:${chip.value}`}
              className="inline-flex max-w-full select-none items-center gap-[3px] rounded-full border border-border bg-card py-[1px] pl-2 pr-1 font-mono text-[11.5px] leading-tight"
            >
              <span className="text-control-placeholder">{chip.qual}:</span>
              <span className="truncate font-medium text-foreground">{chip.value}</span>
              {/* oxlint-disable-next-line manta/shared-controls -- a 9px chip-dismiss control inside an 11.5px filter chip is below every shared icon size. */}
              <button
                type="button"
                aria-label={t('auto.components.TaskPage.search.removeFilter', 'Remove {{chip}}', {
                  chip: `${chip.qual}:${chip.value}`
                })}
                onClick={chip.clear}
                className="flex cursor-pointer items-center border-0 bg-transparent p-[1px] leading-none text-control-placeholder hover:text-foreground"
              >
                <X className="size-[9px]" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            className="min-w-[110px] flex-1 border-0 bg-transparent px-0.5 py-[2px] text-[12.5px] leading-normal text-foreground outline-none placeholder:text-control-placeholder"
            placeholder={t(
              'auto.components.TaskPage.typeSearch.placeholder',
              'Search title or number'
            )}
            aria-label={t('auto.components.TaskPage.typeSearch.aria', 'Search')}
            value={text}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onBlur={() => {
              if (!composing) {
                submitText(text, true)
              }
            }}
            onChange={(e) => {
              const raw = e.target.value
              setText(raw)
              if (
                !composing &&
                /\s$/.test(raw) &&
                /(?:^|\s)(is|author|label|assignee|sort):\S+\s/.test(raw)
              ) {
                submitText(raw)
              }
            }}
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
              submitText(text, true)
            }}
          />
          {dirty ? (
            // oxlint-disable-next-line manta/shared-controls -- the clear-all control lives inside the filter input row at chip scale, below every shared icon size.
            <button
              type="button"
              aria-label={t('auto.components.TaskPage.typeSearch.clearAll', 'Clear all filters')}
              title={t('auto.components.TaskPage.typeSearch.clearAll', 'Clear all filters')}
              onClick={clearAll}
              className="flex cursor-pointer items-center rounded-full border-0 bg-transparent p-0.5 leading-none text-control-placeholder hover:text-foreground"
            >
              <X className="size-[11px]" />
            </button>
          ) : null}
        </div>
        {data && (
          <span
            role="status"
            className="text-[12px] leading-normal text-control-placeholder tabular-nums"
          >
            {data.rows.length !== pool.length &&
              t('tasksUi.matches', '{{total}} matches · ', { total: data.rows.length })}
            {t('tasksUi.loaded', '{{loaded}} loaded locally · {{total}} in repositories', {
              loaded: pool.length,
              total: data.total.toLocaleString(locale)
            })}
          </span>
        )}
      </div>
      <Button
        type="button"
        className="mb-2 @min-[40rem]/rail-page:hidden"
        size="sm"
        variant="secondary"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {t('tasksUi.filters', 'Filters')} · {filterCount}
      </Button>
      <div className={expanded ? '' : '@max-[40rem]/rail-page:hidden'}>
        <div className="space-y-2">
          <PillRow label={t('auto.components.TaskPage.situation.label', 'Role')}>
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
          <RepositoryFilters
            model={model}
            pages={pages}
            upstream={view.upstream}
            onRemote={(upstream) => update({ upstream, expanded: false })}
          />
        </div>

        <div className="mt-2 mb-3 flex flex-wrap items-center gap-3">
          <PillRow radio label={t('auto.components.TaskPage.state.label', 'State')}>
            <Pill
              label={t('auto.components.TaskPage.state.open', 'Open')}
              count={data?.open}
              radioTab={query.state === 'closed' ? -1 : 0}
              active={query.state === 'open'}
              onClick={() => patch({ state: 'open' })}
            />
            <Pill
              label={t('auto.components.TaskPage.state.closed', 'Closed')}
              count={data?.closed}
              radioTab={query.state === 'closed' ? 0 : -1}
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
          <SortMenu
            enabled={!!data}
            local={view.sort}
            sort={query.sort}
            onPick={(key, custom) => {
              patch({ sort: key })
              update({ sort: custom })
            }}
          />
        </div>
      </div>
      <TaskResults
        model={model}
        kind={kind}
        dirty={dirty}
        clearAll={clearAll}
        items={items}
        multiRepo={multiRepo}
        pending={pending}
        overview={!!data}
        partial={overview?.partial}
        hidden={all.length - items.length}
        expand={() => update({ expanded: true })}
        single={selected?.length === 1 ? selected[0] : undefined}
        total={data?.total}
      />
    </div>
  )
}
