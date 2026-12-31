import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowElbowDownLeft, Quotes, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { ImeTextarea } from '@/lib/text-input/ime/ime-text-field'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatQuoteTarget } from './NativeChatSelectionQuote'
import type { QuoteRequest } from './SelectionAddToChatPopover'
import { quoteToken } from './selection-quote'
import { useSelectionSideChat } from './use-selection-side-chat'

export function SelectionActions({
  request,
  close,
  reply
}: {
  request: QuoteRequest
  close: () => void
  reply: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const side = useSelectionSideChat()
  return (
    <div className="flex items-center p-0.5">
      {side && (
        <>
          <span title={side.reason ?? undefined}>
            <Button
              variant="ghost"
              size="xs"
              disabled={Boolean(side.reason)}
              onClick={() => {
                close()
                side.open(quoteToken(request.messageId, request.text))
              }}
            >
              {t('components.native-chat.sidePanel.sideChatSend', 'Ask in side chat')}
            </Button>
          </span>
          <span className="h-3.5 w-px bg-border" />
        </>
      )}
      <Button
        variant="ghost"
        size="xs"
        onClick={() => {
          close()
          reply()
        }}
      >
        {t('components.native-chat.selection.quote', 'Quote')}
      </Button>
    </div>
  )
}

export function SelectionReply({
  request,
  composerRef,
  close
}: {
  request: QuoteRequest
  composerRef: RefObject<NativeChatQuoteTarget | null>
  close: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [value, setValue] = useState('')
  const [failed, setFailed] = useState(false)
  const added = useRef(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const anchor = useRef(request.anchor)
  useLayoutEffect(() => {
    if (typeof Highlight !== 'function' || !CSS.highlights) {
      return
    }
    const name = 'manta-chat-quote'
    const highlight = CSS.highlights.get(name) ?? new Highlight()
    highlight.add(request.range)
    CSS.highlights.set(name, highlight)
    return () => {
      highlight.delete(request.range)
      if (!highlight.size) {
        CSS.highlights.delete(name)
      }
    }
  }, [request.range])
  const placeholder = t('components.native-chat.selection.note', 'Add a note (optional)')
  const add = () => {
    if (added.current) {
      return
    }
    const composer = composerRef.current
    if (!composer?.acceptsText()) {
      setFailed(true)
      return
    }
    // Appending focuses the composer, which can trigger onInteractOutside again.
    added.current = true
    const note = value.trim() ? value : ''
    composer.appendText(quoteToken(request.messageId, request.text) + note)
    close()
  }
  return (
    <Popover open>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        side="top"
        sideOffset={8}
        collisionPadding={8}
        data-focus-behavior="page"
        aria-label={t('components.native-chat.selection.quote', 'Quote')}
        scrollable
        className="w-80 max-w-[calc(100vw-1rem)]"
        onCloseAutoFocus={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          input.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          event.preventDefault()
          close()
        }}
        onInteractOutside={(event) => {
          event.preventDefault()
          if (value.trim()) {
            add()
          } else {
            close()
          }
        }}
      >
        <div className="flex flex-col gap-2 p-2">
          <div className="flex items-start gap-1.5 rounded-lg bg-control-ghost-hover py-1.5 pr-1.5 pl-2">
            <Quotes aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0 text-brand-clay" />
            <div
              className="line-clamp-2 min-w-0 flex-1 text-xs leading-5 wrap-anywhere text-muted-foreground"
              title={request.text}
            >
              {request.text}
            </div>
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xxs"
              aria-label={t('common.cancel', 'Cancel')}
              onClick={close}
            >
              <X aria-hidden />
            </Button>
          </div>
          <div className="flex min-h-7 items-end gap-2 pl-1">
            <ImeTextarea
              ref={input}
              rows={1}
              className="scrollbar-sleek field-sizing-content max-h-40 min-w-0 flex-1 resize-none self-stretch overscroll-contain bg-transparent py-1 text-sm leading-5 outline-none placeholder:text-control-placeholder"
              placeholder={placeholder}
              aria-label={placeholder}
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                setFailed(false)
              }}
              onKeyDown={(event) => {
                event.stopPropagation()
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  add()
                }
              }}
            />
            <Button type="button" variant="composer-primary" size="sm" onClick={add}>
              {t('components.native-chat.selection.add', 'Add to prompt')}
              <ArrowElbowDownLeft aria-hidden className="size-3.5" />
            </Button>
          </div>
          {failed && (
            <div role="alert" className="px-1 text-xs text-destructive">
              {t(
                'components.native-chat.selection.addFailed',
                'The input is unavailable. Try again.'
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
