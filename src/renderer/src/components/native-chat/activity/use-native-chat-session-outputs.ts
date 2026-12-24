import { useMemo } from 'react'
import type { NativeChatMessage } from '../../../../../shared/native-chat/native-chat-types'
import type {
  AgentJournalRenderItem,
  AgentJournalSubmission
} from '../../../../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionLatestTurn } from '../../../../../shared/agent-session/agent-session-wire'
import { nativeChatTurnDiffs } from '../../../../../shared/native-chat/tools/native-chat-turn-diffs'
import { useNativeChatTurnMembership } from '../conversation/slots/use-native-chat-turn-membership'

export type NativeChatSessionOutputFile = {
  path: string
  added: number
  removed: number
  deleted: boolean
}

const NO_OUTPUTS: readonly NativeChatSessionOutputFile[] = []

/** Every file any turn of the session edited, unioned in first-touch order with totals summed. */
export function useNativeChatSessionOutputs(
  messages: readonly NativeChatMessage[],
  journalItems: readonly AgentJournalRenderItem[] | undefined,
  journalSubmissions: readonly AgentJournalSubmission[] | undefined,
  latestTurn: AgentSessionLatestTurn | null | undefined
): readonly NativeChatSessionOutputFile[] {
  const turns = useNativeChatTurnMembership(messages, journalItems, journalSubmissions, latestTurn)
  const source = turns.structureMessages ?? turns.messages
  const { turnKeys, partialTurnKey } = turns
  return useMemo(() => {
    if (!source.length || !turnKeys) {
      return NO_OUTPUTS
    }
    const byTurn = nativeChatTurnDiffs(source, turnKeys, undefined, partialTurnKey)
    const files = new Map<string, NativeChatSessionOutputFile>()
    for (const diff of byTurn.values()) {
      for (const file of diff.files) {
        const prev = files.get(file.path)
        if (prev) {
          prev.added += file.added
          prev.removed += file.removed
          prev.deleted = file.deleted
        } else {
          files.set(file.path, {
            path: file.path,
            added: file.added,
            removed: file.removed,
            deleted: file.deleted
          })
        }
      }
    }
    const union = [...files.values()]
    return union.length ? union : NO_OUTPUTS
  }, [source, turnKeys, partialTurnKey])
}
