import { basename } from 'node:path'
import { hostArchive } from '../../../../../session-tabs/session-archive'
import { readWorkerResumeSession } from '../../../../../orchestration/db/dispatch-context/worker-follow-up-lineage'
import type { WorkerTerminalResourceRow } from '../../../../../orchestration/terminal-authority/release/worker-terminal-ownership'
import type { WorkerTerminalReleaseRuntime } from '../../../../../orchestration/terminal-authority/release/worker-terminal-release-runtime'
import { parsePaneKey } from '../../../../../../../shared/workspace-layout/stable-pane-id'
import { isResumableTuiAgent } from '../../../../../../../shared/agent-session/lifecycle/agent-session-resume'
import { isPersonWorkspaceKey } from '../../../../../../../shared/workspace/identity/person-workspace-key'

export function saveFinishedWorker(
  runtime: WorkerTerminalReleaseRuntime,
  row: WorkerTerminalResourceRow,
  chat?: { sessionId: string; agent?: string; worktreeId: string }
) {
  const worktreeId = chat?.worktreeId ?? row.worktree_id
  if (!worktreeId || isPersonWorkspaceKey(worktreeId)) {
    return null
  }
  const resume = readWorkerResumeSession(row)
  const identity = chat
    ? { kind: 'chat' as const, sessionId: chat.sessionId, agent: chat.agent }
    : resume && isResumableTuiAgent(resume.agent)
      ? { kind: 'terminal' as const, providerSession: resume.providerSession, agent: resume.agent }
      : null
  if (!identity) {
    return null
  }
  const tabId = chat?.sessionId ?? (row.pane_key ? parsePaneKey(row.pane_key)?.tabId : undefined)
  const tab = runtime.savedTabsForWorktree?.(worktreeId).find((t) => t.entityId === tabId)
  if (tab?.isPinned) {
    return null
  }
  const store = hostArchive()
  const entry = store.run({
    action: 'save',
    entry: {
      ...identity,
      worktreeId,
      workspaceName: basename(worktreeId),
      title: tab?.customLabel || tab?.label || identity.agent || row.owner_dispatch_id,
      archivedAt: Date.now(),
      pinned: false,
      automatic: true
    }
  }).entries[0]
  return () => store.run({ action: 'remove', entry })
}
