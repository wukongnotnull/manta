import { basename } from 'node:path'
import { hostArchive } from '../../../../../session-tabs/session-archive'
import { readWorkerResumeSession } from '../../../../../orchestration/db/dispatch-context/worker-follow-up-lineage'
import type { WorkerTerminalResourceRow } from '../../../../../orchestration/terminal-authority/release/worker-terminal-ownership'
import type { WorkerTerminalReleaseRuntime } from '../../../../../orchestration/terminal-authority/release/worker-terminal-release-runtime'
import { parsePaneKey } from '../../../../../../../shared/workspace-layout/stable-pane-id'
import { isResumableTuiAgent } from '../../../../../../../shared/agent-session/lifecycle/agent-session-resume'
import { isArchivableWorkspace } from '../../../../../../../shared/agent-session/session-archive'

export async function saveFinishedWorker(
  runtime: WorkerTerminalReleaseRuntime,
  row: WorkerTerminalResourceRow,
  chat?: { sessionId: string; agent?: string; worktreeId: string }
) {
  const worktreeId = chat?.worktreeId ?? row.worktree_id
  if (!isArchivableWorkspace(worktreeId)) {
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
  const savedTab = () =>
    runtime.savedTabsForWorktree?.(worktreeId).find((t) => t.entityId === tabId)
  const tab = savedTab()
  if (tab?.isPinned) {
    return null
  }
  const store = hostArchive()
  const {
    entries: [entry]
  } = await store.run({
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
  })
  const rollback = () => store.run({ action: 'remove', entry })
  if (savedTab()?.isPinned) {
    await rollback()
    return null
  }
  return rollback
}
