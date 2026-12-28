import { useMemo } from 'react'
import { ShareNetwork as Share2 } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { Bot } from '../../../../../shared/bot-types'
import {
  OWNER_VIEW_ACCOUNT,
  personWorkspaceKey,
  type PersonWorkspaceKey
} from '../../../../../shared/workspace/identity/person-workspace-key'
import { useBotOwnChatTree } from '../use-bot-chat-tree'

export type Teammate = {
  accountId: string
  name: string
  email: string
  key: PersonWorkspaceKey
  lastActiveAt: number
}

/** When each person's chats were last active, by account; the owner's (no person) by OWNER_VIEW_ACCOUNT. */
export function useLastActive(bot: Bot): ReadonlyMap<string, number> {
  const tree = useBotOwnChatTree(bot)
  return useMemo(() => {
    const lastActive = new Map<string, number>()
    for (const chat of tree.chats) {
      const id = chat.person?.accountId ?? OWNER_VIEW_ACCOUNT
      lastActive.set(id, Math.max(lastActive.get(id) ?? 0, chat.lastActiveAt))
    }
    return lastActive
  }, [tree.chats])
}

export function teammateOf(
  bot: Bot,
  person: { accountId: string; name: string },
  email: string,
  lastActive: ReadonlyMap<string, number>
): Teammate {
  return {
    ...person,
    email,
    key: personWorkspaceKey({
      folderWorkspaceId: bot.folderWorkspaceId,
      botId: bot.id,
      accountId: person.accountId
    }),
    lastActiveAt: lastActive.get(person.accountId) ?? 0
  }
}

/** Built like the Connectors tab's empty state: marks, one line, one button. */
export function NoPeople({
  bot,
  onShare,
  embedded
}: {
  bot: Bot
  onShare: (() => void) | null
  embedded: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section className="flex flex-col gap-0.5">
      <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
        <div aria-hidden className="flex -space-x-2">
          {['PS', 'BC', 'AR'].map((initials) => (
            <span
              key={initials}
              className={
                embedded
                  ? 'relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground ring-2 ring-chat-canvas'
                  : 'relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground ring-2 ring-sidebar'
              }
            >
              {initials}
            </span>
          ))}
        </div>
        <p className="max-w-64 text-xs leading-5 text-muted-foreground">
          {t(
            'bots.people.emptyNote',
            'Teammates get their own workspace with {{name}}, running on your computer. Their work stays visible to you.',
            { name: bot.name }
          )}
        </p>
        {onShare ? (
          <Button size="sm" onClick={onShare}>
            <Share2 />
            {t('bots.people.shareButton', 'Share')}
          </Button>
        ) : null}
      </div>
    </section>
  )
}
