// The chat pill always shows avatar + name (no tooltip needed); header containers at most 260 CSS px wide hide it entirely.
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKeyWhen } from '@/store/use-app-store-keys'
import type { Bot } from '../../../../../shared/bot-types'
import type { BotOnHost } from '@/lib/bot-hosts'
import { BotAvatar } from '../BotAvatar'
import './bot-home-banner.css'

/** The chat is on its bot’s page, so this toggles that bot’s Activity panel. */
function toggleBotActivityPanel(): void {
  if (useAppStore.getState().rightSidebarOpen) {
    appStoreActions.setRightSidebarOpen(false)
    return
  }
  appStoreActions.setRightSidebarTab('bot-activity')
  appStoreActions.setRightSidebarOpen(true)
}

/** `note`, muted after the name: whose agent it is (a teammate's) or whose Home (the owner on a
 *  teammate's). A shared agent has no Activity panel here, so its pill opens nothing. */
export function BotHomeBanner({
  bot,
  note,
  opensPage = true,
  panelOpen,
  onOpenPage
}: {
  bot: Pick<Bot, 'id' | 'name' | 'avatar'> & BotOnHost
  note?: string
  opensPage?: boolean
  panelOpen?: boolean
  onOpenPage?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const rightSidebarOpen = useAppStoreKeyWhen(
    opensPage && panelOpen === undefined,
    'rightSidebarOpen',
    (open) => open,
    false
  )
  const expanded = panelOpen ?? rightSidebarOpen
  const content = (
    <>
      <span data-bot-home-banner-avatar="" className="inline-flex items-center justify-center">
        <BotAvatar bot={bot} className="size-full text-sm" />
      </span>
      <span data-bot-home-banner-name="">{bot.name}</span>
      {note ? (
        <span data-bot-home-banner-note="" className="shrink-0 font-normal text-muted-foreground">
          {note}
        </span>
      ) : null}
    </>
  )
  if (!opensPage) {
    return <div data-bot-home-banner="">{content}</div>
  }
  return (
    // oxlint-disable-next-line manta/shared-controls -- the pill's fluid container-query layout is owned by data-bot-home-banner CSS, not Button chrome.
    <button
      type="button"
      data-bot-home-banner=""
      aria-label={t('bots.tabs.homeBanner', "Open {{name}}'s page", { name: bot.name })}
      aria-expanded={expanded}
      onClick={(event) => {
        event.stopPropagation()
        if (onOpenPage) {
          onOpenPage()
        } else {
          toggleBotActivityPanel()
        }
      }}
    >
      {content}
    </button>
  )
}
