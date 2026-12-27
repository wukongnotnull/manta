import { Button } from '@/components/ui/button'
import { ArrowSquareOut as ExternalLink, House, Chat as MessageSquare } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import type { Bot } from '../../../../../shared/bot-types'
import { openBotSession } from '../bot-session-open'
import type { BotItemChatTarget } from './bot-item-chat-target'
import { useBotItemLinkOpened } from './bot-item-link-opened'

export function BotItemChatLink({
  bot,
  chat,
  title
}: {
  bot: Bot
  chat: BotItemChatTarget
  title: string
}): React.JSX.Element {
  const t = useTranslate()
  const onLinkOpened = useBotItemLinkOpened()
  const ChatIcon = chat.isHome ? House : MessageSquare
  return (
    <Button
      type="button"
      disabled={!chat.sessionId}
      title={
        chat.gone && chat.sessionId
          ? t('bots.items.chatDeletedFallback', 'Original chat was deleted. Opens Home Chat.')
          : undefined
      }
      variant="link-quiet"
      size="inlineInherit"
      className="flex min-w-0"
      onClick={() => {
        if (!chat.sessionId) {
          return
        }
        openBotSession(bot, chat.sessionId)
        onLinkOpened?.()
      }}
    >
      <ChatIcon className="size-3 shrink-0 text-muted-foreground" />
      <span className="truncate">{title}</span>
      {chat.sessionId ? <ExternalLink className="size-3 shrink-0 text-muted-foreground" /> : null}
    </Button>
  )
}
