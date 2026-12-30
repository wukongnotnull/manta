import { useId, useState } from 'react'
import { CaretDown, ClockCounterClockwise, X } from '@phosphor-icons/react'
import { Trans } from 'react-i18next'
import { i18n } from '@/i18n/i18n'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  clearNativeChatHandoffContext,
  useNativeChatHandoffContext,
  type NativeChatHandoffContextEntry
} from './native-chat-handoff-context-store'
import { NativeChatHandoffContextExcerpt } from './NativeChatHandoffContextExcerpt'

/** Top context strip shown above the composer when carrying chat context from another worktree. */
export function NativeChatHandoffContextStrip({
  scopeKey,
  onDone
}: {
  scopeKey: string
  onDone: () => void
}): React.JSX.Element | null {
  const entry = useNativeChatHandoffContext(scopeKey)
  if (!entry) {
    return null
  }
  return (
    <HandoffContextStripRow
      key={entry.id}
      entry={entry}
      onRemove={() => {
        clearNativeChatHandoffContext(scopeKey, entry.id)
        onDone()
      }}
    />
  )
}

function HandoffContextStripRow({
  entry,
  onRemove
}: {
  entry: NativeChatHandoffContextEntry
  onRemove: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [previewOpen, setPreviewOpen] = useState(false)
  const previewId = useId()
  const groupLabel = entry.sourceName
    ? t(
        'components.native-chat.handoffContext.stripAriaWithSource',
        'Carrying chat context from {{source}}',
        { source: entry.sourceName }
      )
    : t('components.native-chat.handoffContext.stripAria', 'Carrying previous chat context')
  const headingTemplate = entry.sourceName
    ? t(
        'components.native-chat.handoffContext.stripHeadingWithSource',
        'Carrying chat context from <source>{{source}}</source>',
        { source: entry.sourceName }
      )
    : t('components.native-chat.handoffContext.stripHeading', 'Carrying previous chat context')
  const messageCountLabel =
    entry.messageCount !== null
      ? t('components.native-chat.handoffContext.messageCount', '{{count}} messages', {
          count: entry.messageCount
        })
      : null
  const removeLabel = t('components.native-chat.handoffContext.remove', 'Remove carried context')

  return (
    <div
      role="group"
      aria-label={groupLabel}
      data-native-chat-handoff-strip=""
      className="mb-1.5 flex min-w-0 flex-col gap-1.5"
    >
      <div className="flex min-w-0 items-center gap-1.5 rounded-lg bg-muted/70 py-1 pr-1 pl-2 text-xs text-muted-foreground">
        <ClockCounterClockwise aria-hidden className="size-3.5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 truncate">
          <Trans
            i18n={i18n}
            defaults={headingTemplate}
            components={{ source: <span className="font-medium text-foreground" /> }}
          />
          {messageCountLabel ? (
            <span className="ml-1.5 text-2xs opacity-80">· {messageCountLabel}</span>
          ) : null}
        </span>
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          aria-expanded={previewOpen}
          aria-controls={previewId}
          data-native-chat-handoff-preview-toggle=""
          onClick={() => setPreviewOpen((open) => !open)}
          className="h-5.5 gap-1 px-1.5 text-2xs"
        >
          <span>
            {previewOpen
              ? t('components.native-chat.handoffContext.hidePreview', 'Hide')
              : t('components.native-chat.handoffContext.preview', 'Preview')}
          </span>
          <CaretDown
            aria-hidden
            className={cn(
              'size-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none',
              previewOpen && 'rotate-180'
            )}
          />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={removeLabel}
          title={removeLabel}
          data-native-chat-handoff-remove=""
          onClick={onRemove}
        >
          <X className="size-3.5" aria-hidden />
        </Button>
      </div>
      {previewOpen ? (
        <div
          id={previewId}
          data-native-chat-handoff-preview=""
          className="max-h-40 overflow-y-auto rounded-lg border border-border bg-background/85 px-2.5 py-2 scrollbar-sleek"
        >
          <div className="mb-1.5 text-2xs font-medium text-muted-foreground">
            {t(
              'components.native-chat.handoffContext.previewCaption',
              'Attached automatically when you send your next message'
            )}
          </div>
          <NativeChatHandoffContextExcerpt excerpt={entry.excerpt} />
        </div>
      ) : null}
    </div>
  )
}
