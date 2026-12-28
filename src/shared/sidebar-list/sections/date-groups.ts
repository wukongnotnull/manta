const DATE_GROUP_PREFIX = 'date:'

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Calendar-day lane key in the viewer's local timezone; ordered lexicographically. */
export function getDateGroupKeyForActivity(
  lastActivityAt: number | undefined,
  createdAt?: number | undefined
): string {
  const activityAt =
    typeof lastActivityAt === 'number' && Number.isFinite(lastActivityAt) ? lastActivityAt : 0
  const created = typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : 0
  const timestamp = Math.max(activityAt, created)
  const date = new Date(timestamp)
  return `${DATE_GROUP_PREFIX}${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function isDateGroupKey(key: string): boolean {
  return key.startsWith(DATE_GROUP_PREFIX)
}

export function compareDateGroupKeys(left: string, right: string): number {
  return left === right ? 0 : left > right ? -1 : 1
}

/** Parse the lane day as UTC noon so formatting never shifts it into an adjacent day. */
export function parseDateGroupKey(key: string): Date | null {
  if (!isDateGroupKey(key)) {
    return null
  }
  const match = /^date:(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) {
    return null
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
}

export function formatDateGroupLabel(key: string, locale?: string): string {
  const date = parseDateGroupKey(key)
  if (!date) {
    return key
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date)
}
