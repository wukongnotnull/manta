import { useEffect, useState } from 'react'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { isUnbornGitHead } from '../../../../shared/git/refs/branch-ref-label'
import type { Worktree } from '../../../../shared/worktree/types'
import { searchRuntimeRepoBaseRefs } from '@/runtime/source-control/references/runtime-repo-client'

/** True only when all loaded worktrees have unborn HEADs and the repo has no commit-bearing refs. */
export function useRepoHasNoCommits(args: {
  repoId: string | null | undefined
  hostId: ExecutionHostId | undefined
  isGitProject: boolean
  worktrees: readonly Worktree[]
  enabled?: boolean
  refreshToken?: number
}): boolean {
  const { repoId, hostId, isGitProject, worktrees, enabled = true, refreshToken = 0 } = args
  const allHeadsUnborn =
    isGitProject &&
    Boolean(repoId) &&
    Boolean(hostId) &&
    worktrees.length > 0 &&
    worktrees.every((wt) => isUnbornGitHead(wt.head))

  const probeKey = allHeadsUnborn && enabled && repoId && hostId ? `${hostId}\0${repoId}` : null
  const [emptyProbeKey, setEmptyProbeKey] = useState<string | null>(null)

  useEffect(() => {
    if (!probeKey || !repoId || !hostId) {
      return
    }
    let cancelled = false
    void searchRuntimeRepoBaseRefs(hostId, repoId, '', 1)
      .then((refs) => {
        if (!cancelled) {
          setEmptyProbeKey(refs.length === 0 ? probeKey : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEmptyProbeKey(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [hostId, probeKey, refreshToken, repoId])

  return probeKey !== null && emptyProbeKey === probeKey
}
