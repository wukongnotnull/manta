import type { AgentType } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionFailureFact } from '../../../../../../shared/agent-session/failures/agent-session-failure'
import { dispatchWasWithdrawn } from '../../../../../../shared/agent-session/requests/structured-agent-session-dispatch-rejection'
import { useStructuredAgentSessionStartFailureFacts } from './use-structured-agent-session-start-failure-facts'

/** Start failures scan once a returned queue card or a rejected dispatch makes them visible. */
export function useStructuredSessionStartFailures(
  controller: {
    journalItems: readonly AgentJournalRenderItem[]
    submissions: readonly AgentJournalSubmission[]
  },
  queuedCards: readonly { state: string }[],
  activeAgent: AgentType
): readonly AgentSessionFailureFact[] {
  const needed =
    queuedCards.some((card) => card.state === 'returned') ||
    controller.submissions.some(
      (submission) => submission.dispatchState === 'rejected' && !dispatchWasWithdrawn(submission)
    )
  return useStructuredAgentSessionStartFailureFacts(
    controller.journalItems,
    needed || activeAgent === 'claude' || activeAgent === 'antigravity',
    controller.submissions
  )
}
