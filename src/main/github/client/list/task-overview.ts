import { z } from 'zod'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { githubRepoIdentityKey } from '../../../../shared/github/repositories/repository-identity-key'
import type { TaskRemotePage } from '../../../../shared/github/work-items/work-item-types'
import { ghExecFileAsync } from '../../../git/command-runner/hosted-cli/gh-exec-file'
import { createGhRateLimitBlockedError } from '../../../git/command-runner/hosted-cli/gh-rate-limit-breaker'
import { noteRepositoryRateLimitSpend, repositoryRateLimitGuard } from '../../api/rate-limit'
import {
  ghRepoExecOptions,
  githubRepoContext,
  type LocalGitExecOptions
} from '../../repositories/github-repository-identity'
import { githubHostExecOptions } from '../../repositories/github-repository-host'
import type { ResolvedPrWorkItemSource } from './work-item-list-request'
import { mapIssueWorkItem, mapPullRequestWorkItem } from '../map/work-item'
import type { MainWorkItem } from '../map/work-item-field-coercion'

const response = lazyZodSchema(() => {
  const user = z.object({ login: z.string(), avatarUrl: z.string().optional() })
  const counts = z.object({ totalCount: z.number() })
  const page = counts.extend({
    nodes: z.array(
      z.looseObject({
        number: z.number(),
        title: z.string(),
        url: z.string(),
        state: z.string(),
        createdAt: z.string(),
        updatedAt: z.string(),
        author: user.nullish(),
        labels: z.object({ nodes: z.array(z.object({ name: z.string(), color: z.string() })) }),
        assignees: z.object({ nodes: z.array(user) }),
        comments: counts,
        reviewRequests: z
          .object({ nodes: z.array(z.object({ requestedReviewer: user.partial().nullish() })) })
          .optional(),
        reactionGroups: z.array(z.object({ content: z.string(), users: counts })).nullish()
      })
    )
  })
  return z.object({
    data: z.object({
      viewer: user,
      repository: z.object({ open: page, closed: page }),
      rateLimit: z.object({ cost: z.number() })
    })
  })
})

function overviewQuery(pr: boolean) {
  const rows = (
    states: string
  ) => `${pr ? 'pullRequests' : 'issues'}(states:[${states}],first:30,orderBy:{field:CREATED_AT,direction:DESC}){
 totalCount nodes{number title state url createdAt updatedAt author{login avatarUrl}
 labels(first:20){nodes{name color}} assignees(first:20){nodes{login avatarUrl}}
 comments{totalCount} reactionGroups{content users{totalCount}}
 ${pr ? 'headRepositoryOwner{login} headRefName baseRefName headRefOid isDraft reviewRequests(first:20){nodes{requestedReviewer{... on User{login avatarUrl}}}}' : 'stateReason'}
 }}`
  return `query($owner:String!, $name:String!){viewer{login} rateLimit{cost} repository(owner:$owner,name:$name){
 open:${rows('OPEN')} closed:${rows(pr ? 'CLOSED,MERGED' : 'CLOSED')}}}`
}

export async function readTaskOverview(
  path: string,
  connectionId: string | null | undefined,
  local: LocalGitExecOptions,
  sources: ResolvedPrWorkItemSource,
  kind: 'issue' | 'pr'
) {
  const pages: TaskRemotePage<MainWorkItem>[] = []
  const seen = new Set<string>()
  let partial = false
  for (const remote of ['origin', 'upstream'] as const) {
    const repo = sources[`${remote}Candidate`]
    if (!repo || seen.has(githubRepoIdentityKey(repo))) {
      continue
    }
    seen.add(githubRepoIdentityKey(repo))
    const options = {
      ...ghRepoExecOptions(githubRepoContext(path, connectionId, local)),
      ...githubHostExecOptions(repo)
    }
    try {
      const guard = repositoryRateLimitGuard(options, 'graphql', options)
      if (guard.blocked) {
        throw createGhRateLimitBlockedError('graphql', guard.resetAt * 1000)
      }
      const { stdout } = await ghExecFileAsync(
        [
          'api',
          'graphql',
          '-F',
          'query=@-',
          '-f',
          `owner=${repo.owner}`,
          '-f',
          `name=${repo.repo}`
        ],
        { ...options, stdin: overviewQuery(kind === 'pr'), idempotent: true }
      )
      const { data } = response.parse(JSON.parse(stdout))
      noteRepositoryRateLimitSpend(options, 'graphql', data.rateLimit.cost, options)
      const { open, closed } = data.repository
      const items = [...open.nodes, ...closed.nodes].map((node) => {
        const fields = {
          ...node,
          labels: node.labels.nodes,
          assignees: node.assignees.nodes,
          reviewRequests: node.reviewRequests?.nodes.map((r) => r.requestedReviewer).filter(Boolean)
        }
        const item =
          kind === 'pr' ? mapPullRequestWorkItem(fields, repo) : mapIssueWorkItem(fields, repo)
        return {
          ...item,
          commentCount: node.comments.totalCount,
          reactionCounts: Object.fromEntries(
            (node.reactionGroups ?? []).map((g) => [g.content, g.users.totalCount])
          )
        }
      })
      pages.push({
        repo,
        remote,
        viewer: data.viewer.login,
        open: open.totalCount,
        closed: closed.totalCount,
        items
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw error
      }
      partial = true
    }
  }
  return { pages, partial }
}
