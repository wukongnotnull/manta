import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { isLeadDoneUnderMonitoring } from '../../../../../../shared/agent-status/lifecycle/agent-lead-status-fold'

export type SessionRowStatus = Pick<DashboardAgentRow, 'state' | 'entry' | 'childRow'>

// Only the session list follows the finished turn. The live entry still owns the background work.
export function sessionRowStatus(row: SessionRowStatus): SessionRowStatus {
  if (
    row.childRow ||
    row.state !== 'working' ||
    row.entry.sessionBoundary ||
    !isLeadDoneUnderMonitoring(row.entry)
  ) {
    return row
  }
  return { state: 'done', entry: { ...row.entry, state: 'done', workingMode: undefined } }
}
