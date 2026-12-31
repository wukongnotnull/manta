import { useCallback, useEffect, useRef, useState } from 'react'
import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { GitHubSlice } from '@/store/github/github-slice-contract'
import { getTaskPageGitHubRepoArgs } from '../../task-page-source-context'
import { githubTaskBinding } from '@/lib/work-items/github/github-task-observation'

export const INBOX_REVIEW_QUERY = 'is:pr is:open review-requested:@me'
export const INBOX_AUTHORING_QUERY = 'is:pr is:open author:@me'
export const INBOX_ASSIGNED_QUERY = 'is:issue is:open assignee:@me'

const INBOX_PER_REPO_LIMIT = 10
const INBOX_DISPLAY_LIMIT = 25

export type GitHubInboxData = {
  review: GitHubWorkItem[]
  authoring: GitHubWorkItem[]
  assigned: GitHubWorkItem[]
}

type InboxModel = {
  unreachableTaskSourceHostIds: Parameters<typeof getTaskPageGitHubRepoArgs>[1]
  selectedRepos: Repo[]
  fetchWorkItemsAcrossRepos: GitHubSlice['fetchWorkItemsAcrossRepos']
}

/** The cross-repo "需要你的" inbox: three fixed GitHub searches fanned out over the selected repos. */
export function useGitHubInbox(model: InboxModel, enabled: boolean) {
  const { selectedRepos, fetchWorkItemsAcrossRepos } = model
  const [data, setData] = useState<GitHubInboxData>({ review: [], authoring: [], assigned: [] })
  const [failed, setFailed] = useState(false)
  const [loadedKey, setLoadedKey] = useState('')
  const [pending, setPending] = useState(false)
  const [refreshNonce, setRefreshNonce] = useState(0)

  const reposKey = selectedRepos.map(githubTaskBinding).join('|')
  // The effect keys on reposKey, so the repo objects themselves come from a ref
  // synced every commit; identity churn cannot retrigger the fan-out.
  const selectedReposRef = useRef(selectedRepos)
  const unreachable = useRef(model.unreachableTaskSourceHostIds)
  const unreachableKey = [...model.unreachableTaskSourceHostIds].sort().join('|')
  useEffect(() => {
    selectedReposRef.current = selectedRepos
    unreachable.current = model.unreachableTaskSourceHostIds
  })

  const refresh = useCallback(() => setRefreshNonce((n) => n + 1), [])

  useEffect(() => {
    if (!enabled || reposKey === '') {
      return
    }
    let cancelled = false
    setPending(true)
    const repoArgs = getTaskPageGitHubRepoArgs(selectedReposRef.current, unreachable.current)
    let partial = false
    const run = async (query: string): Promise<GitHubWorkItem[]> => {
      try {
        const result = await fetchWorkItemsAcrossRepos(
          repoArgs,
          INBOX_PER_REPO_LIMIT,
          INBOX_DISPLAY_LIMIT,
          query,
          refreshNonce > 0 ? { force: true } : {}
        )
        if (
          !result ||
          result.failedCount ||
          result.githubUnavailable ||
          result.requestFailureCount
        ) {
          partial = true
        }
        return result?.items ?? []
      } catch {
        partial = true
        return []
      }
    }
    void Promise.all([
      run(INBOX_REVIEW_QUERY),
      run(INBOX_AUTHORING_QUERY),
      run(INBOX_ASSIGNED_QUERY)
    ]).then(([review, authoring, assigned]) => {
      if (cancelled) {
        return
      }
      setFailed(partial)
      setLoadedKey(reposKey)
      setData({ review, authoring, assigned })
      setPending(false)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, reposKey, refreshNonce, fetchWorkItemsAcrossRepos, unreachableKey])

  return {
    data: loadedKey === reposKey ? data : { review: [], authoring: [], assigned: [] },
    pending: !!reposKey && (pending || loadedKey !== reposKey),
    failed: failed && loadedKey === reposKey,
    refresh
  }
}
