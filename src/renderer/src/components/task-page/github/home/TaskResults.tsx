import type { TaskPageComposerActionsModel as Model } from '../../use-task-page-composer-actions'
import type { RemotePage, TaskKind } from './use-task-overview'
import { PaginationBar } from '../../PaginationBar'
import { useTranslate } from '@/i18n/use-translate'
import { Circle as CircleDot, GitPullRequest, ArrowUpRight, CaretDown } from '@phosphor-icons/react'
import { TypeRow } from './TypeRow'
import { Button } from '@/components/ui/button'
export function TaskResults({
  model,
  kind,
  dirty,
  clearAll,
  items,
  multiRepo,
  pending,
  overview,
  partial,
  hidden,
  expand,
  single,
  total
}: {
  model: Model
  kind: TaskKind
  dirty: boolean
  clearAll: () => void
  items: RemotePage['items']
  multiRepo: boolean
  pending: boolean
  overview: boolean
  partial?: boolean
  hidden: number
  expand: () => void
  single?: RemotePage
  total?: number
}) {
  const t = useTranslate()
  const EmptyIcon = kind === 'prs' ? GitPullRequest : CircleDot
  const error = pending || overview ? null : model.tasksError
  const unavailable = !pending && !overview && model.githubUnavailable
  const repo = single?.repo
  return (
    <div>
      {!error &&
        !unavailable &&
        (partial || (!overview && model.unresolvedSourceRepos.length > 0)) && (
          <p role="status" className="py-2 text-xs text-status-warning-text">
            {t('tasksUi.partial', 'Some tasks could not be loaded. Refresh to retry.')}
          </p>
        )}
      {error ? (
        <div className="border-b border-border px-2 py-3 text-sm text-destructive wrap-anywhere">
          {error}
        </div>
      ) : null}
      {!error && unavailable ? (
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
      {pending || (!overview && model.showGitHubTaskSkeletons && !items.length) ? (
        <div className="flex flex-col">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2">
              <div className="h-3 w-10 animate-pulse rounded bg-muted/70" />
              <div className="h-3.5 flex-1 animate-pulse rounded bg-muted/70" />
              <div className="h-3 w-16 animate-pulse rounded bg-muted/60" />
            </div>
          ))}
        </div>
      ) : items.length === 0 && !error && !unavailable ? (
        <div className="flex flex-col items-center gap-1.5 py-14 text-center">
          <EmptyIcon className="size-5 text-control-placeholder" />
          <div className="text-[13.5px] font-medium text-foreground">
            {kind === 'prs'
              ? t('auto.components.TaskPage.empty.noMatchingPrs', 'No matching pull requests')
              : t('auto.components.TaskPage.empty.noMatchingIssues', 'No matching issues')}
          </div>
          <div className="text-[12.5px] text-control-placeholder">
            {t(
              'auto.components.TaskPage.empty.adjustFilters',
              'Try adjusting the search or filters'
            )}
          </div>
          {dirty && (
            <Button variant="ghost" size="sm" onClick={clearAll}>
              {t('auto.components.TaskPage.typeSearch.clearAll', 'Clear all filters')}
            </Button>
          )}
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

      {hidden > 0 ? (
        <Button
          size="sm"
          variant="ghost"
          className="h-[30px] w-full justify-start gap-1.5 rounded-lg px-3 py-1.5 text-xs leading-normal font-normal text-muted-foreground tabular-nums"
          onClick={expand}
        >
          {t('tasksUi.expand', 'Show {{total}} more', { total: hidden })}
          <CaretDown className="size-[11px]" />
        </Button>
      ) : repo && items.length > 0 ? (
        <a
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent"
          href={`https://${repo.host || 'github.com'}/${repo.owner}/${repo.repo}/${kind === 'prs' ? 'pulls' : 'issues'}`}
          target="_blank"
          rel="noreferrer"
        >
          {t('tasksUi.viewAll', 'View all {{total}} on GitHub', { total: total?.toLocaleString() })}
          <ArrowUpRight className="size-[11px]" />
        </a>
      ) : null}
      {!overview && items.length > 0 && !model.showGitHubTaskSkeletons && model.totalPages > 1 ? (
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
