import type { AgentListStatus } from '../../agent-status/presentation/agent-list-status'

const SESSION_STATUS_GROUP_PREFIX = 'session-status:'

export const SESSION_STATUS_GROUP_ORDER = [
  'needs-attention',
  'in-progress',
  'failed',
  'interrupted',
  'done',
  'idle'
] as const

export type SessionStatusGroupId = (typeof SESSION_STATUS_GROUP_ORDER)[number]

export function getSessionStatusGroupId(status: AgentListStatus): SessionStatusGroupId {
  switch (status) {
    case 'waiting':
    case 'blocked':
    case 'permission':
      return 'needs-attention'
    case 'working':
    case 'monitoring':
      return 'in-progress'
    case 'failed':
    case 'unconfirmed':
      return 'failed'
    case 'interrupted':
      return 'interrupted'
    case 'done':
      return 'done'
    case 'idle':
    case 'unverifiable':
      return 'idle'
  }
}

export function getSessionStatusGroupKey(status: SessionStatusGroupId): string {
  return `${SESSION_STATUS_GROUP_PREFIX}${status}`
}

export function isSessionStatusGroupKey(key: string): boolean {
  return key.startsWith(SESSION_STATUS_GROUP_PREFIX)
}

export const SESSION_STATUS_GROUP_DEFAULT_LABELS: Record<SessionStatusGroupId, string> = {
  'needs-attention': 'Needs attention',
  'in-progress': 'In progress',
  failed: 'Failed',
  interrupted: 'Interrupted',
  done: 'Done',
  idle: 'Idle'
}
