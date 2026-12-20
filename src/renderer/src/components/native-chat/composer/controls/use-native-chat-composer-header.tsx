import { useMemo, type ReactNode } from 'react'
import { useShallow } from '@/store/shallow'
import { useAppStoreEntry, useAppStoreFields } from '@/store/use-app-store-keys'
import { useBotForWorkspace } from '@/components/bots/bot-workspace'
import type { AgentType } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import type { SessionOptionDescriptor } from '../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatRecallSource } from '../../drafts/native-chat-sent-prompt-history'
import type { NativeChatStructuredComposerTransport } from '../submit/native-chat-structured-composer-transport'
import {
  createNativeChatComposerWorkspaceSelector,
  SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS
} from './native-chat-composer-workspace'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'

export function useNativeChatComposerHeader({
  terminalTabId,
  draftScopeKey,
  structuredTransport,
  isWorking,
  pending,
  agent,
  sessionOptionsSnapshot,
  recallSource,
  composerHeader,
  hidden
}: {
  terminalTabId: string
  draftScopeKey: string
  structuredTransport?: NativeChatStructuredComposerTransport
  isWorking: boolean
  pending: boolean
  agent?: AgentType
  sessionOptionsSnapshot?: readonly SessionOptionDescriptor[]
  recallSource?: NativeChatRecallSource
  composerHeader?: ReactNode
  hidden: boolean
}): ReactNode {
  const { worktreeId, runtimeEnvironmentId, pendingCreationId } = structuredTransport ?? {}
  const hasTransport = structuredTransport !== undefined
  const selector = useMemo(
    () =>
      createNativeChatComposerWorkspaceSelector(
        terminalTabId,
        hasTransport
          ? { worktreeId, runtimeEnvironmentId: runtimeEnvironmentId ?? null }
          : undefined,
        pendingCreationId
      ),
    [terminalTabId, worktreeId, runtimeEnvironmentId, hasTransport, pendingCreationId]
  )
  const workspace = useAppStoreFields(
    SEAM_NATIVE_CHAT_COMPOSER_WORKSPACE_FIELDS,
    useShallow(selector)
  )
  const pendingEntry = useAppStoreEntry('pendingWorktreeCreations', pendingCreationId ?? null)
  const pageBot = useBotForWorkspace(workspace.worktreeId ?? null)

  if (composerHeader !== undefined) {
    return composerHeader
  }
  if (hidden || pageBot !== null || workspace.isFloating) {
    return undefined
  }
  if (!workspace.hostId && !workspace.projectName && !workspace.checkout && !pendingEntry) {
    return undefined
  }

  const hasHistory =
    (recallSource?.messages.length ?? 0) > 0 || (recallSource?.commands?.length ?? 0) > 0

  return (
    <NativeChatComposerWorkspace
      terminalTabId={terminalTabId}
      draftScopeKey={draftScopeKey}
      structuredTransport={structuredTransport}
      isWorking={isWorking}
      pending={pending}
      worktreeBridge={{
        agent,
        sessionOptionsSnapshot,
        structuredTransport,
        messages: recallSource?.messages,
        hasHistory
      }}
    />
  )
}
