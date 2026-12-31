import { useTranslate } from '@/i18n/use-translate'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { Pill, PillRow } from './type-situation-controls'
import { isUpstreamTaskRepo } from '../../task-repo-scope'
import { areStringSetsEqual } from '../../task-page-string-set-equality'

export function RepositoryFilters({ model }: { model: TaskPageComposerActionsModel }) {
  const t = useTranslate()
  const { taskPickerRepos, repoSelection, setRepoSelection } = model
  const own = taskPickerRepos.filter((repo) => !isUpstreamTaskRepo(repo))
  const upstream = taskPickerRepos.filter(isUpstreamTaskRepo)
  const all = new Set(own.map((repo) => repo.id))
  const choice = (repo: (typeof taskPickerRepos)[number]) => (
    <Pill
      key={repo.id}
      label={repo.displayName}
      active={repoSelection.size === 1 && repoSelection.has(repo.id)}
      onClick={() => setRepoSelection(new Set([repo.id]))}
    />
  )
  return (
    <>
      {own.length > 0 && (
        <PillRow label={t('tasksUi.own', 'Your repositories')}>
          {own.length > 1 && (
            <Pill
              label={t('auto.components.TaskPage.situation.all', 'All')}
              active={areStringSetsEqual(all, repoSelection)}
              onClick={() => setRepoSelection(all)}
            />
          )}
          {own.map(choice)}
        </PillRow>
      )}
      {upstream.length > 0 && (
        <PillRow label={t('tasksUi.upstream', 'Upstream repositories')}>
          {upstream.map(choice)}
        </PillRow>
      )}
    </>
  )
}
