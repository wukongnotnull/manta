import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { NativeChatBackgroundTaskRun } from '../NativeChatBackgroundTaskRun'
import type { RuntimeClientTarget } from '../../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { AgentJournalCursor } from '../../../../../../../shared/agent-session/journal/agent-session-journal-identity'
import type { AgentSessionHistoryResult } from '../../../../../../../shared/agent-session/agent-session-wire'
import type { NativeChatBackgroundTaskBlock } from '../../../../../../../shared/native-chat/native-chat-types'
import type { WorkerDockRowView } from './WorkerDockRow'
import { WorkerDockCommandBlock } from './WorkerDockCommandBlock'
import { useWorkerDockCommandDetail } from './use-worker-dock-command-detail'

export function WorkerDockProviderOutput({
  row,
  sessionId,
  target,
  inDialog = false
}: {
  row: WorkerDockRowView
  sessionId: string
  target: RuntimeClientTarget
  inDialog?: boolean
}) {
  // Keep the exact command bound to the invocation that was opened.
  const [held] = useState(row)
  const t = useTranslate()
  const [block, setBlock] = useState<NativeChatBackgroundTaskBlock | null>(null)
  const command = useWorkerDockCommandDetail(held, sessionId, target)
  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (held.settlement || !held.providerId) {
        return
      }
      let cursor: AgentJournalCursor | undefined
      for (let page = 0; page < 20; page++) {
        const result = await callRuntimeRpc<AgentSessionHistoryResult>(
          target,
          'agentSession.history',
          {
            sessionId,
            direction: cursor ? 'before' : 'tail',
            ...(cursor ? { cursor } : {}),
            limit: 50
          }
        )
        if (cancelled || !result.ok) {
          return
        }
        for (const item of result.page.items.toReversed()) {
          if (item.body.kind !== 'message') {
            continue
          }
          const found = item.body.blocks.find(
            (candidate): candidate is NativeChatBackgroundTaskBlock =>
              candidate.type === 'background-task' && candidate.taskId === held.providerId
          )
          if (found) {
            setBlock(found)
            return
          }
        }
        if (!result.page.hasOlder || !result.page.window.oldest) {
          return
        }
        cursor = result.page.window.oldest
      }
    })().catch(() => {})
    return () => {
      cancelled = true
    }
  }, [held, row.state, sessionId, target])
  const isCommand = held.kind === 'command'
  return (
    <>
      {isCommand ? (
        <WorkerDockCommandBlock
          text={command.exact ?? row.title}
          exact={command.exact !== null}
          onCopy={command.copy}
          inDialog={inDialog}
        />
      ) : null}
      {block ? (
        <NativeChatBackgroundTaskRun block={block} showsCommand={!isCommand} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {row.reason ??
            (row.kind === 'agent'
              ? t(
                  'components.native-chat.workerDock.subagentResultUnavailable',
                  'Subagent result unavailable'
                )
              : row.kind !== 'worker'
                ? t('components.native-chat.workerDock.commandOutputPending', 'No output yet.')
                : t(
                    'components.native-chat.workerDock.resultUnavailable',
                    'Worker result unavailable'
                  ))}
        </p>
      )}
    </>
  )
}
