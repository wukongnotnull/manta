import { useContext } from 'react'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import {
  NativeChatEmbeddedSideChatContext,
  useNativeChatSideChatSourceForTab
} from '../side-panel/side-chat/native-chat-side-chat-source'
import {
  useNativeChatSideChatLink,
  findSideChatTab
} from '../side-panel/side-chat/native-chat-side-chat-links'
import { appendQuoteToChatDraft } from '../drafts/native-chat-selection-quote-draft'
import { structuredAgentSessionDraftScopeKey } from '../drafts/native-chat-draft-scope'
import { requestNativeChatComposerFocus } from '../composer/focus/native-chat-composer-focus-intent'

export function useSelectionSideChat() {
  const view = useContext(NativeChatViewTabContext)
  const embedded = useContext(NativeChatEmbeddedSideChatContext)
  const source = useNativeChatSideChatSourceForTab(view?.tabId ?? null)
  const link = useNativeChatSideChatLink(source?.sessionId ?? null)
  const tab = useAppStoreEntry(
    'unifiedTabsByWorktree',
    link ? (view?.worktreeId ?? null) : null,
    (tabs) => (link ? findSideChatTab(tabs, link) : null)
  )
  const dock = view?.conversation
  if (embedded || !dock || !source || (!source.sideChat && !tab)) {
    return null
  }
  return {
    reason: tab ? null : source.sideChat?.notReadyReason,
    open(token: string) {
      if (tab) {
        appendQuoteToChatDraft(structuredAgentSessionDraftScopeKey(tab.entityId), token)
      } else {
        source.question.append(token)
      }
      appStoreActions.openChatDockKind(dock, 'side-chat')
      if (tab) {
        requestNativeChatComposerFocus(tab.id, { revealDraft: true })
      }
    }
  }
}
