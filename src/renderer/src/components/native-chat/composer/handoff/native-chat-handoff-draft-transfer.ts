import { useAppStore } from '@/store'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import { isNativeChatOrcaCard } from '../../../../../../shared/native-chat/native-chat-orca-card'
import { buildAgentSessionHandoffContext } from '../../../../../../shared/native-chat/transcript/agent-session-handoff-context'
import { withHandoffContextBlock } from '../../../../../../shared/native-chat/transcript/handoff-context-block'

function resolveSourceWorktreeName(sourceWorktreeId: string | undefined): string | null {
  if (!sourceWorktreeId) {
    return null
  }
  const worktreesByRepo = selectWorktreesByRepo(useAppStore.getState())
  for (const list of Object.values(worktreesByRepo)) {
    const match = list.find((candidate) => candidate.id === sourceWorktreeId)
    if (match) {
      return resolveWorktreeDisplayName(match) || null
    }
  }
  return null
}

function countHandoffMessages(messages: readonly NativeChatMessage[]): number {
  return messages.filter(
    (message) =>
      !isNativeChatOrcaCard(message) && (message.role === 'user' || message.role === 'assistant')
  ).length
}

import { formatAgentTypeLabel } from '../../../../../../shared/agent-status/presentation/agent-type-label'
import type { AgentType } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import {
  nativeChatReplyCustody,
  readNativeChatReplyTarget,
  restoreNativeChatReplyTarget,
  settleNativeChatReplySend
} from '../reply/native-chat-reply-target'
import { withNativeChatReplyContext } from '../reply/native-chat-reply-quote'
import type { NativeChatStructuredComposerTransport } from '../submit/native-chat-structured-composer-transport'
import { captureNativeChatHandoffForSend } from './native-chat-handoff-context-store'

/** Builds the transferred draft text, wrapping an excerpt of the prior chat when requested. */
export function buildWorktreeHandoffDraftText(args: {
  rawDraft: string
  sourceWorktreeId: string | undefined
  hasHistory: boolean
  carryContext: boolean
  messages: readonly NativeChatMessage[]
}): string {
  const excerpt =
    args.hasHistory && args.carryContext
      ? buildAgentSessionHandoffContext(args.messages).trim()
      : ''
  if (!excerpt) {
    return args.rawDraft
  }
  return withHandoffContextBlock(args.rawDraft, {
    sourceName: resolveSourceWorktreeName(args.sourceWorktreeId),
    messageCount: countHandoffMessages(args.messages) || null,
    excerpt
  })
}

/** Captures reply + handoff context for a structured send with shared consume/restore custody. */
export function prepareStructuredSendContext(args: {
  draftScopeKey: string
  agent: AgentType
  text: string
  carriesContext: boolean
  transport: NativeChatStructuredComposerTransport
}):
  | { error: string }
  | {
      text: string
      hasReply: boolean
      consume: () => void
      restore: () => void
      replyCustody: () => number | null
    } {
  const reply = args.carriesContext ? readNativeChatReplyTarget(args.draftScopeKey) : null
  const handoff = args.carriesContext ? captureNativeChatHandoffForSend(args.draftScopeKey) : null
  let nextText = args.text
  if (reply) {
    const body = args.transport.addressReply?.(nextText, reply.groupBotId) ?? { text: nextText }
    if ('error' in body) {
      return { error: body.error }
    }
    nextText = withNativeChatReplyContext(body.text, reply, formatAgentTypeLabel(args.agent))
  }
  if (handoff) {
    nextText = handoff.apply(nextText)
  }
  let replyTakenAt: number | undefined
  return {
    text: nextText,
    hasReply: reply !== null,
    consume: () => {
      if (settleNativeChatReplySend(args.draftScopeKey, reply?.id) && reply) {
        replyTakenAt = nativeChatReplyCustody(args.draftScopeKey)
      }
      handoff?.consume()
    },
    restore: () => {
      if (reply && replyTakenAt !== undefined) {
        restoreNativeChatReplyTarget(args.draftScopeKey, reply, replyTakenAt)
      }
      handoff?.restore()
    },
    replyCustody: () => replyTakenAt ?? null
  }
}
