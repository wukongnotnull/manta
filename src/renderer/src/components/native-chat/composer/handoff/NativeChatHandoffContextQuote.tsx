import { useId } from 'react'
import { ArrowElbowDownRight, CaretDown } from '@phosphor-icons/react'
import { Trans } from 'react-i18next'
import { i18n } from '@/i18n/i18n'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { HandoffContextBlock } from '../../../../../../shared/native-chat/transcript/handoff-context-block'
import { useNativeChatDisclosure } from '../../messages/disclosure/native-chat-disclosure-store'
import { NativeChatHandoffContextExcerpt } from './NativeChatHandoffContextExcerpt'

/** Collapsible carried-context quote rendered above the user's words inside a sent message bubble. */
export function NativeChatHandoffContextQuote({
  messageId,
  handoff,
  className
}: {
  messageId: string
  handoff: HandoffContextBlock
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const { open, setOpen } = useNativeChatDisclosure(`handoff-context:${messageId}`, false)
  const bodyId = useId()
  const headingTemplate = handoff.sourceName
    ? t(
        'components.native-chat.handoffContext.sentHeadingWithSource',
        'Carried context from <source>{{source}}</source>',
        { source: handoff.sourceName }
      )
    : t('components.native-chat.handoffContext.sentHeading', 'Carried previous chat context')
  const countSuffix =
    handoff.messageCount !== null
      ? t('components.native-chat.handoffContext.sentMessageCount', '({{count}} messages)', {
          count: handoff.messageCount
        })
      : null

  return (
    <div
      data-native-chat-handoff-quote=""
      className={cn('mb-1.5 flex min-w-0 flex-col', className)}
    >
      <Button
        type="button"
        variant="ghost-muted"
        size="xs"
        aria-expanded={open}
        aria-controls={bodyId}
        data-native-chat-handoff-quote-toggle=""
        onClick={() => setOpen(!open)}
        className="-ml-1.5 h-6 w-fit max-w-full justify-start gap-1.5 px-1.5 text-xs font-normal"
      >
        <ArrowElbowDownRight aria-hidden className="size-3 shrink-0" />
        <span className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 truncate">
            <Trans
              i18n={i18n}
              defaults={headingTemplate}
              components={{ source: <span className="font-medium text-foreground" /> }}
            />
          </span>
          {countSuffix ? <span className="shrink-0 opacity-80">{countSuffix}</span> : null}
        </span>
        <CaretDown
          aria-hidden
          className={cn(
            'size-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none',
            open && 'rotate-180'
          )}
        />
      </Button>
      {open ? (
        <div
          id={bodyId}
          data-native-chat-handoff-quote-body=""
          className="mt-1 mb-1 max-h-48 overflow-y-auto border-l-2 border-primary/50 pl-2.5 scrollbar-sleek"
        >
          <NativeChatHandoffContextExcerpt excerpt={handoff.excerpt} />
        </div>
      ) : null}
    </div>
  )
}
