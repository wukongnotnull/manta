import { useTranslate } from '@/i18n/use-translate'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { Pill, PillRow } from './type-situation-controls'
import type { RemotePage } from './use-task-overview'
import { areStringSetsEqual } from '../../task-page-string-set-equality'

export function RepositoryFilters({
  model,
  pages,
  upstream = false,
  onRemote
}: {
  model: TaskPageComposerActionsModel
  pages?: RemotePage[]
  upstream?: boolean
  onRemote?: (up: boolean) => void
}) {
  const t = useTranslate()
  const { taskPickerRepos, repoSelection, setRepoSelection } = model
  const own = pages
    ? pages
        .filter((p) => p.remote === 'origin' && p.items.length)
        .map((p) => ({ id: p.repoId, label: p.repo.repo, count: p.open }))
    : taskPickerRepos.map((r) => ({ id: r.id, label: r.displayName, count: undefined }))
  const ups = pages?.filter((p) => p.remote === 'upstream' && p.items.length) ?? []
  const all = new Set(taskPickerRepos.map((r) => r.id))
  const select = (ids: Set<string>, up = false) => {
    onRemote?.(up)
    setRepoSelection(ids)
  }
  const isAll = !upstream && areStringSetsEqual(all, repoSelection)
  return (
    <>
      <PillRow label={t('tasksUi.own', 'Yours')}>
        <Pill
          label={t('auto.components.TaskPage.situation.all', 'All')}
          active={isAll}
          count={pages ? own.reduce((n, p) => n + (p.count ?? 0), 0) : undefined}
          onClick={() => select(all)}
        />
        {own.map((r) => (
          <Pill
            key={r.id}
            label={r.label}
            count={r.count}
            active={!upstream && !isAll && repoSelection.size === 1 && repoSelection.has(r.id)}
            onClick={() => select(new Set([r.id]))}
          />
        ))}
      </PillRow>
      {ups.length > 0 && (
        <PillRow label={t('tasksUi.upstream', 'Upstream')}>
          {ups.map((p) => (
            <Pill
              key={p.repoId}
              label={`${p.repo.owner}/${p.repo.repo}`}
              count={p.open}
              active={upstream && repoSelection.has(p.repoId)}
              onClick={() => select(new Set([p.repoId]), true)}
            />
          ))}
        </PillRow>
      )}
    </>
  )
}
