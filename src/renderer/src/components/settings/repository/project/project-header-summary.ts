import type { Project } from '../../../../../../shared/project/project-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { isFolderRepo } from '../../../../../../shared/repository/repo-kind'
import type { Translate } from '@/i18n/use-translate'

export function formatProjectHeaderSummary(project: Project, repo: Repo, t: Translate): string {
  const members = project.members
  if (members && members.length > 0) {
    const repoCount = members.filter((member) => member.kind === 'git').length
    const folderCount = members.length - repoCount
    const parts: string[] = []
    if (repoCount > 0) {
      parts.push(
        t('settings.project.header.repoCount', '{{count}} repositories', {
          count: repoCount,
          defaultValue_one: '{{count}} repository'
        })
      )
    }
    if (folderCount > 0) {
      parts.push(
        t('settings.project.header.folderCount', '{{count}} folders', {
          count: folderCount,
          defaultValue_one: '{{count}} folder'
        })
      )
    }
    return parts.join(' · ')
  }
  return isFolderRepo(repo)
    ? t('settings.project.header.folderCount', '{{count}} folders', {
        count: 1,
        defaultValue_one: '{{count}} folder'
      })
    : t('settings.project.header.repoCount', '{{count}} repositories', {
        count: 1,
        defaultValue_one: '{{count}} repository'
      })
}
