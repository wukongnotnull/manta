import type { GitHubWorkItem } from '../../../../../../shared/github/work-items/work-item-types'
import type { TypeQueryModel } from './github-type-query'
import type { RemotePage } from './use-task-overview'

export const reactions = {
  THUMBS_UP: '👍',
  THUMBS_DOWN: '👎',
  LAUGH: '😄',
  HOORAY: '🎉',
  CONFUSED: '😕',
  HEART: '❤️',
  ROCKET: '🚀',
  EYES: '👀'
}
export type LocalSort = {
  field: 'bestmatch' | 'reactions'
  reaction: string
  order: 'asc' | 'desc'
}
export type TaskView = { upstream?: boolean; sort?: LocalSort; expanded?: boolean; search?: string }

function relevance(item: GitHubWorkItem, q: string) {
  if (!q) {
    return 0
  }
  if (String(item.number) === q) {
    return 100
  }
  const index = item.title.toLowerCase().indexOf(q)
  return index === 0 ? 50 : index === -1 ? 0 : 30 - Math.min(index, 29)
}

export function taskRows(pages: RemotePage[], query: TypeQueryModel, sort?: LocalSort) {
  const q = query.freeText
    .trim()
    .toLowerCase()
    .replace(/^#(?=\d+$)/, '')
  const [by, order] = (query.sort ?? 'created-desc').split('-')
  const field = sort?.field ?? by
  const direction = (sort?.order ?? order) === 'desc' ? -1 : 1
  const pool: GitHubWorkItem[] = []
  const rows: GitHubWorkItem[] = []
  let open = 0,
    closed = 0
  for (const page of pages) {
    open += page.open
    closed += page.closed
    for (const item of page.items) {
      const isOpen = item.state === 'open' || item.state === 'draft'
      if (query.state !== 'all' && isOpen !== (query.state === 'open')) {
        continue
      }
      pool.push(item)
      const authored = item.author === page.viewer
      const assigned = item.assignees?.some((a) => a.login === page.viewer)
      const review = item.reviewRequests?.some((a) => a.login === page.viewer)
      if (
        (query.situation === 'authored' && !authored) ||
        (query.situation === 'assigned' && !assigned) ||
        (query.situation === 'review' && !review) ||
        (query.situation === 'involves' && !(authored || assigned || review))
      ) {
        continue
      }
      if (
        (query.author && query.author !== item.author) ||
        (query.assignee && !item.assignees?.some((a) => a.login === query.assignee)) ||
        !query.labels.every((l) => item.labels.includes(l))
      ) {
        continue
      }
      if (!q || item.title.toLowerCase().includes(q) || String(item.number).includes(q)) {
        rows.push(item)
      }
    }
  }
  rows.sort((a, b) => {
    const updated = b.updatedAt.localeCompare(a.updatedAt)
    if (field === 'bestmatch') {
      return relevance(b, q) - relevance(a, q) || updated
    }
    const value = (i: GitHubWorkItem) =>
      field === 'reactions'
        ? (i.reactionCounts?.[sort?.reaction ?? 'THUMBS_UP'] ?? 0)
        : (i.commentCount ?? 0)
    const diff =
      field === 'created'
        ? (a.createdAt ?? '').localeCompare(b.createdAt ?? '')
        : field === 'updated'
          ? -updated
          : value(a) - value(b)
    return diff * direction || updated
  })
  return {
    pool,
    rows,
    open,
    closed,
    total: query.state === 'open' ? open : query.state === 'closed' ? closed : open + closed
  }
}
