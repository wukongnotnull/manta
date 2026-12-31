import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowUp } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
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
  const [sending, setSending] = useState(false)
  const busy = useRef(false)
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
  const placeholder = t('components.native-chat.selection.reply', 'Reply to {{name}}', {
    name: composerRef.current?.agentLabel ?? ''
  })
  const sendLabel = t('components.native-chat.selection.send', 'Send reply')
  const payload = () => quoteToken(request.messageId, request.text) + value
  const add = () => {
    if (busy.current) {
      return
    }
    if (!composerRef.current?.acceptsText()) {
      setFailed(true)
      return
    }
    busy.current = true
    composerRef.current.appendText(payload())
    close()
  }
  const send = async () => {
    if (busy.current || !value.trim()) {
      return
    }
    busy.current = true
    setSending(true)
    try {
      if (await composerRef.current?.sendQuote?.(payload())) {
        close()
        return
      }
    } catch {
      // Keep the unsent reply in this box.
    }
    busy.current = false
    setSending(false)
    setFailed(true)
    input.current?.focus()
  }
  return (
    <Popover open>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        side="top"
        sideOffset={8}
        collisionPadding={8}
        data-focus-behavior="page"
        className="w-80 max-w-[calc(100vw-1rem)] px-3 py-2"
        onCloseAutoFocus={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          input.current?.focus()
        }}
        onEscapeKeyDown={(event) => {
          event.preventDefault()
          if (!busy.current) {
            close()
          }
        }}
        onInteractOutside={(event) => {
          event.preventDefault()
          if (!busy.current) {
            if (value.trim()) {
              add()
            } else {
              close()
            }
          }
        }}
      >
        <div
          className="my-1 truncate border-l-2 border-border pl-2 text-xs text-muted-foreground"
          title={request.text}
        >
          {request.text}
        </div>
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            rows={1}
            readOnly={sending}
            className="field-sizing-content max-h-40 min-h-7 min-w-0 flex-1 resize-none bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground"
            placeholder={placeholder}
            aria-label={placeholder}
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setFailed(false)
            }}
            onKeyDown={(event) => {
              event.stopPropagation()
              if (
                event.key !== 'Enter' ||
                event.shiftKey ||
                event.nativeEvent.isComposing ||
                event.keyCode === 229
              ) {
                return
              }
              event.preventDefault()
              if (event.metaKey || event.ctrlKey) {
                void send()
              } else {
                add()
              }
            }}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  aria-label={sendLabel}
                  variant="ghost"
                  size="icon-sm"
                  disabled={sending || !value.trim()}
                  onClick={() => void send()}
                >
                  <ArrowUp className="size-4" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <div className="grid grid-cols-[1fr_auto] gap-x-3">
                <span>{t('components.native-chat.selection.add', 'Add to prompt')}</span>
                <kbd>↵</kbd>
                <span>{sendLabel}</span>
                <kbd>{getShortcutPlatform() === 'darwin' ? '⌘' : 'Ctrl+'}↵</kbd>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
        {failed && (
          <div role="alert" className="text-xs text-destructive">
            {t('components.native-chat.messageNotSent', 'Message not sent')}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
