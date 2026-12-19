import { memo, type ComponentProps } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { AgentType } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import type { SessionOptionDescriptor } from '../../../../../../shared/native-chat/input/native-chat-session-options'
import type { NativeChatRecallSource } from '../../drafts/native-chat-sent-prompt-history'
import type { NativeChatStructuredComposerTransport } from '../submit/native-chat-structured-composer-transport'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'
import { NativeChatComposerWorktreeBar } from './NativeChatComposerWorktreeBar'

export const NativeChatComposerDetails = memo(function NativeChatComposerDetails({
  agent,
  sessionOptionsSnapshot,
  structuredTransport,
  recallSource,
  hidden,
  ...rest
}: Omit<ComponentProps<typeof NativeChatComposerWorkspace>, 'worktreeBridge'> & {
  draftScopeKey?: string
  agent?: AgentType
  sessionOptionsSnapshot?: readonly SessionOptionDescriptor[]
  structuredTransport?: NativeChatStructuredComposerTransport
  recallSource?: NativeChatRecallSource
  hidden?: boolean
}): React.JSX.Element | null {
  const shown = useAppStoreKey(
    'settings',
    (settings) => settings?.nativeChatComposerDetails === true
  )
  const hasHistory =
    (recallSource?.messages.length ?? 0) > 0 || (recallSource?.commands?.length ?? 0) > 0
  const props = {
    ...rest,
    structuredTransport,
    worktreeBridge: {
      agent,
      sessionOptionsSnapshot,
      structuredTransport,
      messages: recallSource?.messages,
      hasHistory
    }
  }
  if (hidden) {
    return null
  }
  return shown ? (
    <NativeChatComposerWorkspace {...props} />
  ) : (
    <NativeChatComposerWorktreeBar {...props} />
  )
})
