import type { NativeChatComposerInput } from './native-chat-composer-input'

/** Opens the slash picker as typing the trigger would: prepends `/` unless the draft already has one. */
export function insertNativeChatSlashTrigger(input: NativeChatComposerInput | null): void {
  if (!input?.insertText || input.disabled) {
    return
  }
  // A frame after Radix's setTimeout(0) trigger restoration, which beats same-tick focus.
  requestAnimationFrame(() => {
    if (!input.insertText) {
      return
    }
    input.focus()
    if (!input.value.startsWith('/')) {
      input.setSelectionRange(0, 0)
      input.insertText('/')
    }
  })
}
