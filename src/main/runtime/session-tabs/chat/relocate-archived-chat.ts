import { hostArchive } from '../session-archive'
import type { ArchiveRecord } from '../../../../shared/agent-session/session-archive'
import type { AgentSessionExecutionLocation } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { isPersonWorkspaceKey } from '../../../../shared/workspace/identity/person-workspace-key'
import { isFloatingWorkspaceId } from '../../../../shared/workspace/identity/floating-workspace-worktree'
import {
  StructuredWorkspaceUnavailable,
  type prepareStructuredWorkspaceAuthority
} from './structured-workspace-authority'
import { getStructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { AgentSessionRecordStore } from '../../agent-session/records/agent-session-record-store'
export async function relocateArchivedChat(
  entry: ArchiveRecord,
  workspaceId: string,
  store: AgentSessionRecordStore,
  prepare: (
    location: AgentSessionExecutionLocation
  ) => ReturnType<typeof prepareStructuredWorkspaceAuthority>,
  resolve: (selector: string) => Promise<AgentSessionExecutionLocation>
): Promise<boolean> {
  if (
    entry.kind !== 'chat' ||
    isPersonWorkspaceKey(workspaceId) ||
    isFloatingWorkspaceId(workspaceId)
  ) {
    return false
  }
  const old = store.getConversation(entry.sessionId)?.location
  if (!old || old.workspaceId !== entry.worktreeId) {
    return false
  }
  try {
    const original = await prepare(old)
    original.release()
    return false
  } catch (error) {
    if (!(error instanceof StructuredWorkspaceUnavailable) || error.reason !== 'removed') {
      return false
    }
  }
  const target = await resolve(`id:${workspaceId}`)
  if (
    target.workspaceId !== workspaceId ||
    target.executionHostId !== old.executionHostId ||
    target.wslDistro !== old.wslDistro
  ) {
    return false
  }
  const authority = await prepare(target)
  try {
    if (!(await hostArchive().run({ action: 'current', entry })).applied) {
      return false
    }
    authority.check()
    const moved = await store.rekeyWorkspaceLocations([
      {
        archivedSessionId: entry.sessionId,
        fromWorkspaceId: old.workspaceId,
        toWorkspaceId: workspaceId,
        toWorkspaceKind: target.workspaceKind,
        executionHostId: old.executionHostId
      }
    ])
    if (!moved.includes(entry.sessionId)) {
      return false
    }
    getStructuredAgentSessionHost()?.tabs.rekeyWorkspaceLocations(moved)
    return true
  } finally {
    authority.release()
  }
}
