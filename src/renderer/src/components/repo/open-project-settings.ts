import type { Repo } from '../../../../shared/repository/repo-types'
import { getRepoExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { appStoreActions } from '@/store/actions'

export function openProjectSettings(repo: Repo, sectionId?: string): void {
  appStoreActions.openSettingsTarget({
    pane: 'repo',
    repoId: repo.id,
    hostId: getRepoExecutionHostId(repo),
    sectionId
  })
  appStoreActions.openSettingsPage()
}
