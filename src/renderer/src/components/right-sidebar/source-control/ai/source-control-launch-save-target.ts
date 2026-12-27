import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { SourceControlAiWriteTarget } from '../../../../../../shared/source-control/ai/settings/source-control-ai-recipe-save'

export function sourceControlLaunchSaveTargetFromValue(
  value: string,
  repo: Pick<Repo, 'id'> | null
): SourceControlAiWriteTarget | null {
  if (value === 'repo' && repo?.id) {
    return { type: 'repo', repoId: repo.id }
  }
  if (value === 'global') {
    return { type: 'global' }
  }
  return null
}
