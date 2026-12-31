import type { ExecutionHostId } from '../../../shared/execution-host/execution-host'
import type { Repo, RepoKind } from '../../../shared/repository/repo-types'
import { detectGitRemoteIdentity } from './repo-git-remote-identity'

export async function detectRepoLocalMetadata({
  repoPath,
  kind,
  executionHostId
}: {
  repoPath: string
  kind: RepoKind
  executionHostId: ExecutionHostId
}): Promise<Pick<Repo, 'gitRemoteIdentity' | 'repoIcon'>> {
  const gitRemoteIdentity =
    kind === 'git'
      ? await detectGitRemoteIdentity(repoPath, executionHostId, { hostGit: true })
      : null
  return {
    repoIcon: null,
    ...(gitRemoteIdentity ? { gitRemoteIdentity } : {})
  }
}
