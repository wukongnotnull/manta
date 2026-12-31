import { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/store/index'
import { githubTaskBinding } from '@/lib/work-items/github/github-task-observation'
import {
  getGitHubSourceTarget,
  getGitHubWorkItemRequestContext,
  listGitHubWorkItemsForRepo
} from '@/store/github/work-items/work-item-routing'
import { getRepoExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { githubRepoIdentityKey } from '../../../../../../shared/github/repositories/repository-identity-key'
import type {
  GitHubWorkItem,
  TaskRemotePage
} from '../../../../../../shared/github/work-items/work-item-types'
import { getTaskPageGitHubRepoArgs } from '../../task-page-source-context'
import type { TaskPageComposerActionsModel as Model } from '../../use-task-page-composer-actions'

export type RemotePage = TaskRemotePage<GitHubWorkItem> & { repoId: string }
type Overview = { pages: RemotePage[]; partial: boolean }
export type TaskKind = 'issues' | 'prs'
export type OverviewLoader = (model: Model, kind: TaskKind) => Promise<Overview>
const loadOverview: OverviewLoader = async (model, kind) => {
  const repos = model.taskPickerRepos
  const args = getTaskPageGitHubRepoArgs(repos, model.unreachableTaskSourceHostIds)
  const state = useAppStore.getState()
  const results = await Promise.allSettled(
    args.map(async ({ repoId, path, sourceContext, hostUnreachable }, index) => {
      if (hostUnreachable) {
        return
      }
      const repo = repos[index]
      const target = getGitHubSourceTarget(state, repo, sourceContext)
      const context = getGitHubWorkItemRequestContext(state, target, repoId, path, sourceContext)
      const result = await listGitHubWorkItemsForRepo(context, {
        limit: 30,
        taskOverview: kind === 'issues' ? 'issue' : 'pr'
      })
      const snapshot = result.taskOverview
      if (!snapshot) {
        return
      }
      const repoHostId = getRepoExecutionHostId(repo)
      return {
        partial: snapshot.partial,
        pages: snapshot.pages.map((page) => ({
          ...page,
          repoId,
          items: page.items.map((item) => ({ ...item, repoId, repoHostId }))
        }))
      }
    })
  )
  const pages: RemotePage[] = []
  let partial = false
  const seen = new Set<string>()
  for (const result of results) {
    if (result.status === 'rejected' || !result.value) {
      partial = true
      continue
    }
    partial ||= result.value.partial
    for (const page of result.value.pages) {
      const key = [page.remote, page.items[0]?.repoHostId, githubRepoIdentityKey(page.repo)].join(
        ':'
      )
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      pages.push(page)
    }
  }
  return { pages, partial }
}

export function useTaskOverview(
  model: Model,
  kind: TaskKind | null,
  refresh: number,
  load = loadOverview
) {
  const [cache, setCache] = useState<Partial<Record<TaskKind, Overview & { key: string }>>>({})
  const latest = useRef(model)
  useEffect(() => {
    latest.current = model
  })
  const key = JSON.stringify([
    model.taskPickerRepos.map(githubTaskBinding),
    [...model.unreachableTaskSourceHostIds].sort()
  ])
  const invalidation = model.workItemsInvalidationNonce
  useEffect(() => {
    if (!kind) {
      return
    }
    let cancelled = false
    void load(latest.current, kind)
      .catch(() => ({ pages: [], partial: true }))
      .then((result) => {
        if (!cancelled) {
          setCache((old) => ({ ...old, [kind]: { ...result, key } }))
        }
      })
    return () => {
      cancelled = true
    }
  }, [kind, key, refresh, invalidation, load])
  const current = kind ? cache[kind] : null
  return current?.key === key ? current : undefined
}
