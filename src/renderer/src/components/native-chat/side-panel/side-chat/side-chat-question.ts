import { appendNativeChatQuote } from '../../../../../../shared/native-chat/input/quotes/native-chat-quote-selection'

// Before the first fork the question belongs to the source, even while its dock is closed.
export function createSideChatQuestion() {
  let draft = ''
  let revision = 0
  const listeners = new Set<() => void>()
  return {
    read: () => draft,
    edit: (text: string) => {
      draft = text
    },
    append: (token: string) => {
      draft = appendNativeChatQuote(draft, token)
      revision++
      for (const notify of listeners) {
        notify()
      }
    },
    revision: () => revision,
    subscribe: (notify: () => void) => {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    }
  }
}
