import type { Repo } from '../../../../shared/repository/repo-types'
export function isUpstreamTaskRepo(repo: Repo): boolean {
  return (
    repo.issueSourcePreference === 'upstream' ||
    (!!repo.upstream && repo.issueSourcePreference !== 'origin')
  )
}
