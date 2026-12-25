import {
  parseTaskQuery,
  serializeTaskQuery,
  type ParsedTaskQuery
} from '../../../../../../shared/work-items/task-query'

export type TypeSituationKey = 'all' | 'authored' | 'assigned' | 'involves' | 'review'
export type TypeSortKey =
  | 'created-desc'
  | 'created-asc'
  | 'updated-desc'
  | 'updated-asc'
  | 'comments-desc'
  | 'comments-asc'

export type TypeQueryModel = {
  state: 'open' | 'closed' | 'all'
  situation: TypeSituationKey
  author: string | null
  assignee: string | null
  labels: string[]
  sort: TypeSortKey | null
  freeText: string
}

const INVOLVES_ME = 'involves:@me'
const SORT_RE = /^sort:(created|updated|comments)-(asc|desc)$/

/** Read one GitHub search query into the situation model; involves:/sort: ride in freeText because the shared parser passes them through. */
export function readTypeQuery(rawQuery: string): TypeQueryModel {
  const parsed = parseTaskQuery(rawQuery)
  const freeTokens = parsed.freeText.split(/\s+/).filter(Boolean)
  let involves = false
  let sort: TypeSortKey | null = null
  const rest: string[] = []
  for (const token of freeTokens) {
    if (token.toLowerCase() === INVOLVES_ME) {
      involves = true
      continue
    }
    const sortMatch = token.match(SORT_RE)
    if (sortMatch) {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: SORT_RE only matches the sort field and direction pairs that form valid keys.
      sort = `${sortMatch[1]}-${sortMatch[2]}` as TypeSortKey
      continue
    }
    rest.push(token)
  }
  let situation: TypeSituationKey = 'all'
  let author: string | null = null
  let assignee: string | null = null
  if (parsed.reviewRequested === '@me') {
    situation = 'review'
  } else if (parsed.authors.length === 1 && parsed.authors[0] === '@me') {
    situation = 'authored'
  } else if (parsed.assignee === '@me') {
    situation = 'assigned'
  } else if (involves) {
    situation = 'involves'
  }
  if (situation !== 'authored' && parsed.authors.length > 0) {
    author = parsed.authors[0]
  }
  if (situation !== 'assigned' && parsed.assignee) {
    assignee = parsed.assignee
  }
  return {
    state:
      parsed.state === 'closed' || parsed.state === 'merged'
        ? 'closed'
        : parsed.state === 'open'
          ? 'open'
          : 'all',
    situation,
    author,
    assignee,
    labels: parsed.labels,
    sort,
    freeText: rest.join(' ')
  }
}

/** Serialize back to a GitHub search query; scope (is:pr/is:issue) is the caller's tab. */
export function writeTypeQuery(model: TypeQueryModel, scope: 'issue' | 'pr'): string {
  const parsed: ParsedTaskQuery = {
    scope,
    state: model.state === 'all' ? null : model.state,
    draft: false,
    assignee: model.situation === 'assigned' ? '@me' : model.assignee,
    authors: model.situation === 'authored' ? ['@me'] : model.author ? [model.author] : [],
    reviewRequested: model.situation === 'review' ? '@me' : null,
    reviewedBy: null,
    labels: model.labels,
    freeText: ''
  }
  const extras: string[] = []
  if (model.situation === 'involves') {
    extras.push(INVOLVES_ME)
  }
  if (model.sort) {
    extras.push(`sort:${model.sort}`)
  }
  if (model.freeText.trim()) {
    extras.push(model.freeText.trim())
  }
  const base = serializeTaskQuery(parsed)
  return [base, ...extras].filter(Boolean).join(' ')
}
