import { useCallback, useEffect, useRef, useState } from 'react'
import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { GitHubSlice } from '@/store/github/github-slice-contract'
import { getTaskPageRepoSourceContext } from '@/lib/work-items/task-repo-source-context'

export const INBOX_REVIEW_QUERY = 'is:pr is:open review-requested:@me'
export const INBOX_AUTHORING_QUERY = 'is:pr is:open author:@me'
export const INBOX_ASSIGNED_QUERY = 'is:open assignee:@me'

const INBOX_PER_REPO_LIMIT = 10
const INBOX_DISPLAY_LIMIT = 25

export type GitHubInboxData = {
  review: GitHubWorkItem[]
  authoring: GitHubWorkItem[]
  assigned: GitHubWorkItem[]
}

type InboxModel = {
  selectedRepos: Repo[]
  fetchWorkItemsAcrossRepos: GitHubSlice['fetchWorkItemsAcrossRepos']
}

/** The cross-repo "需要你的" inbox: three fixed GitHub searches fanned out over the selected repos. */
export function useGitHubInbox(model: InboxModel, enabled: boolean) {
  const { selectedRepos, fetchWorkItemsAcrossRepos } = model
  const [data, setData] = useState<GitHubInboxData>({ review: [], authoring: [], assigned: [] })
  const [pending, setPending] = useState(false)
  const [refreshNonce, setRefreshNonce] = useState(0)
  const generationRef = useRef(0)
  const reposKey = selectedRepos.map((r) => `${r.id}:${r.path}`).join('|')
  // The effect keys on reposKey, so the repo objects themselves come from a ref
  // synced every commit; identity churn cannot retrigger the fan-out.
  const selectedReposRef = useRef(selectedRepos)
  useEffect(() => {
    selectedReposRef.current = selectedRepos
  })

  const refresh = useCallback(() => setRefreshNonce((n) => n + 1), [])

  useEffect(() => {
    if (!enabled || reposKey === '') {
      return
    }
    const generation = ++generationRef.current
    setPending(true)
    const repoArgs = selectedReposRef.current.map((r) => ({
      repoId: r.id,
      path: r.path,
      executionHostId: r.executionHostId,
      sourceContext: getTaskPageRepoSourceContext(r, 'github')
    }))
    const run = async (query: string): Promise<GitHubWorkItem[]> => {
      try {
        const result = await fetchWorkItemsAcrossRepos(
          repoArgs,
          INBOX_PER_REPO_LIMIT,
          INBOX_DISPLAY_LIMIT,
          query,
          refreshNonce > 0 ? { force: true } : {}
        )
        return result?.items ?? []
      } catch {
        return []
      }
    }
    void Promise.all([
      run(INBOX_REVIEW_QUERY),
      run(INBOX_AUTHORING_QUERY),
      run(INBOX_ASSIGNED_QUERY)
    ]).then(([review, authoring, assigned]) => {
      if (generationRef.current !== generation) {
        return
      }
      // A PR both authored/under review and assigned stays in its PR section; issues keep theirs.
      const prKeys = new Set(
        [...review, ...authoring].map((i) => `${i.repoId}:${i.type}:${i.number}`)
      )
      setData({
        review,
        authoring,
        assigned: assigned.filter(
          (i) => i.type === 'issue' || !prKeys.has(`${i.repoId}:${i.type}:${i.number}`)
        )
      })
      setPending(false)
    })
  }, [enabled, reposKey, refreshNonce, fetchWorkItemsAcrossRepos])

  return { data, pending, refresh }
}
