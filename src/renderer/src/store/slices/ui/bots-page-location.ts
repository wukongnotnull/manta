import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { WorktreeNavHistoryEntry } from './workspace-navigation-history'

/** One selection inside the Bots page, as recorded in app back/forward history. hostId+id matches
 *  botSidebarEntryKey's cross-host uniqueness; the Home chat is a semantic home entry because a
 *  shared bot's Home session is the host's to assign. */
export type BotsPageLocation =
  | { kind: 'bot-home'; hostId: ExecutionHostId; botId: string }
  | { kind: 'bot-chat'; hostId: ExecutionHostId; botId: string; sessionId: string }
  | { kind: 'group-room'; hostId: ExecutionHostId; groupId: string; roomId: string }

/** One Bots page selection as a history entry. */
export type WorktreeNavHistoryBotsPageEntry = {
  kind: 'bots-page'
  location: BotsPageLocation
}

/** How the next recorded selection enters history: a new step, or a step back to the previous one. */
export type BotsPageVisitMode = 'push' | 'return'

/** Identity for de-duplication. */
export function botsPageLocationKey(location: BotsPageLocation): string {
  switch (location.kind) {
    case 'bot-home':
      return `home:${location.hostId}:${location.botId}`
    case 'bot-chat':
      return `chat:${location.hostId}:${location.botId}:${location.sessionId}`
    case 'group-room':
      return `room:${location.hostId}:${location.groupId}:${location.roomId}`
  }
}

/** The plain page sentinel or one of its semantic selections. */
export function isBotsHistoryEntry(entry: WorktreeNavHistoryEntry | undefined): boolean {
  return entry === 'bots' || (typeof entry === 'object' && entry.kind === 'bots-page')
}
