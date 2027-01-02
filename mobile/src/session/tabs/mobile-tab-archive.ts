import {
  archiveIdentity,
  type ArchiveRecord
} from '../../../../src/shared/agent-session/session-archive'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import { mobileArchive, mobileArchiveTarget } from '../../agent-history/mobile-session-archive'
import { mobileStructuredSessionStatusFeed } from '../native-chat/agent-session/mobile-structured-session-status-feed'
import { mobileNativeChatScopeKey } from '../native-chat/conversation/mobile-native-chat-scope-key'
import { readMobileNativeChatDraftText } from '../native-chat/composer/drafts/mobile-native-chat-draft-store'
import { readMobileNativeChatDraftInputs } from '../native-chat/composer/drafts/mobile-native-chat-draft-inputs'
import { readMobileNativeChatInFlightSendsByScope } from '../native-chat/composer/delivery/mobile-native-chat-in-flight-sends'
import type { MobileSessionTab } from './mobile-session-tabs'

const archivedTabIds = new WeakMap<ArchiveRecord, string>()
export function removeArchiveTombstones(rows: ArchiveRecord[], closed: Map<string, number>) {
  for (const row of rows) {
    const id = archivedTabIds.get(row)
    if (id) {
      closed.delete(id)
    }
  }
}

export async function saveMobileTabArchive(
  client: RpcClient,
  hostId: string,
  worktreeId: string,
  tab: MobileSessionTab,
  bulk: boolean,
  live: () => MobileSessionTab | undefined
) {
  const summary =
    tab.type === 'agent-session'
      ? mobileStructuredSessionStatusFeed(client).getSnapshot().get(tab.sessionId)
      : undefined
  if (bulk && (('isPinned' in tab && tab.isPinned) || summary?.keepRunningOnClose)) {
    throw new Error('Protected tab')
  }
  if (summary?.keepRunningOnClose) {
    return
  }
  const entry = mobileArchiveTarget(tab, worktreeId)
  if (!entry) {
    return
  }
  if (
    entry.kind === 'chat' &&
    summary?.status === null &&
    !summary.latestPrompt &&
    !summary.hostExecutionOwned
  ) {
    const key = mobileNativeChatScopeKey(hostId, worktreeId, tab.id)
    const inputs = readMobileNativeChatDraftInputs(key)
    if (
      key &&
      !readMobileNativeChatDraftText(key) &&
      !inputs.files.length &&
      !inputs.images.length &&
      !inputs.skills.length &&
      !inputs.pending &&
      !readMobileNativeChatInFlightSendsByScope().has(key)
    ) {
      return
    }
  }
  const result = await mobileArchive(client, { action: 'save', entry })
  const saved = result.entries[0]
  if (!saved || !result.applied) {
    throw new Error('Could not save archive')
  }
  const candidate = live()
  const current = candidate && mobileArchiveTarget(candidate, worktreeId)
  if (
    !current ||
    current.pinned !== entry.pinned ||
    archiveIdentity(entry) !== archiveIdentity(current)
  ) {
    await mobileArchive(client, { action: 'remove', entry: saved })
    throw new Error('Session changed')
  }
  archivedTabIds.set(saved, tab.id)
  return saved
}
