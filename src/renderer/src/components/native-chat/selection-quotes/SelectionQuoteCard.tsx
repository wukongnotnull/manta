import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { ArrowBendUpLeft, CaretDown, CaretRight, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { requestNativeChatMessageReveal } from '../composer/reply/native-chat-reply-context'
import type { SelectionQuote } from './selection-quote'

export function SelectionQuoteCard({
  quote,
  remove
}: {
  quote: SelectionQuote
  remove?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [expanded, setExpanded] = useState(false)
  const [missing, setMissing] = useState(false)
  const Toggle = expanded ? CaretDown : CaretRight
  const label = remove
    ? t('components.native-chat.selection.remove', 'Remove quote')
    : t('components.native-chat.reply.showOriginal', 'Show the original message')
  return (
    <span
      contentEditable={false}
      className="my-1 inline-flex w-full min-w-0 items-start gap-1 border-l-2 border-border pl-2 align-middle text-xs text-muted-foreground"
    >
      <Button
        type="button"
        aria-expanded={expanded}
        variant="ghost-muted"
        size="inlineText"
        className="min-w-0 flex-1"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="flex min-w-0 flex-1 items-start gap-1 text-left">
          <Toggle aria-hidden className="mt-1 size-3 shrink-0" />
          <span className={expanded ? 'whitespace-pre-wrap break-words' : 'truncate'}>
            {quote.text}
          </span>
        </span>
      </Button>
      {missing && (
        <span role="status">
          {t('components.native-chat.reply.originalUnavailable', 'Message unavailable')}
        </span>
      )}
      <Button
        type="button"
        variant="ghost-muted"
        size="icon-xxs"
        title={label}
        aria-label={label}
        onClick={(event) => {
          if (remove) {
            return remove()
          }
          const reveal = (from: Element | null) =>
            requestNativeChatMessageReveal(from, quote, { probe: false, focus: event.detail === 0 })
          const parent = event.currentTarget.closest(
            '[data-native-chat-side-chat-tab-id]'
          )?.parentElement
          setMissing(!reveal(event.currentTarget) && !reveal(parent ?? null))
        }}
      >
        {remove ? <X className="size-3.5" /> : <ArrowBendUpLeft className="size-3.5" />}
      </Button>
    </span>
  )
}
