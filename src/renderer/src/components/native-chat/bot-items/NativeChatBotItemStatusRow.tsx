// Quiet unified status row for the agent's own item creation or status moves inside an update fold.
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { BotItemStatusIcon } from '@/components/bots/items/BotItemStatusIcon'
import { botItemStatusName } from '@/components/bots/items/bot-item-status-name'
import { openBotItemInHome } from '@/components/bots/items/bot-item-open'
import {
  botItemNoteStatusItems,
  type BotItemNoteView
} from '../../../../../shared/bots/bot-item-note'
import {
  NATIVE_CHAT_TIMELINE_ICON_SLOT_CLASS,
  NATIVE_CHAT_TIMELINE_ROW_CLASS,
  NATIVE_CHAT_TIMELINE_ROW_INTERACTIVE_CLASS,
  NativeChatTimelineRightSlot
} from '../messages/events/native-chat-timeline-row'

export function NativeChatBotItemStatusRow({ note }: { note: BotItemNoteView }): React.JSX.Element {
  const t = useTranslate()
  const items = botItemNoteStatusItems(note)
  return (
    <div className="flex flex-col gap-0.5">
      {items.map((item) => {
        const status = botItemStatusName(item.status, t)
        return (
          <Button
            key={item.uid}
            type="button"
            variant="hit-zone"
            size="inlineInherit"
            data-bot-item-status-row=""
            aria-label={t('bots.items.chat.chipLabel', '{{title}}, {{status}}', {
              title: item.title,
              status
            })}
            className="w-full"
            onClick={() => openBotItemInHome(item.uid, note.owner?.botId)}
          >
            <span
              className={cn(
                NATIVE_CHAT_TIMELINE_ROW_CLASS,
                NATIVE_CHAT_TIMELINE_ROW_INTERACTIVE_CLASS,
                'cursor-pointer text-left'
              )}
            >
              <span aria-hidden className={NATIVE_CHAT_TIMELINE_ICON_SLOT_CLASS}>
                <BotItemStatusIcon status={item.status} />
              </span>
              <span className="flex min-w-0 grow basis-0 items-center gap-1.5">
                <span
                  className="min-w-0 truncate font-medium text-chat-foreground"
                  title={item.title}
                >
                  {item.title}
                </span>
                <span aria-hidden className="shrink-0">
                  ·
                </span>
                <span className="shrink-0 whitespace-nowrap text-xs text-chat-foreground-faint">
                  {status}
                </span>
              </span>
              <NativeChatTimelineRightSlot kind="open" revealOnHover />
            </span>
          </Button>
        )
      })}
    </div>
  )
}
