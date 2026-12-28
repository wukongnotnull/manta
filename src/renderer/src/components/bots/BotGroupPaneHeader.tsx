import { useMemo } from 'react'
import { SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDocumentDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import { botGroupFaces } from '../../../../shared/bots/bot-group-face-layout'
import { NativeChatSettingsButton } from '../native-chat/appearance/NativeChatSettingsButton'
import { ChatHeaderSidebarSpacer } from '../native-chat/dock-zones/chat-dock-leading-corner'
import { BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS } from '../native-chat/side-panel/native-chat-side-panel-kinds'
import { BotGroupFaces } from './BotGroupFaces'
import './home-chat/bot-home-banner.css'

const HEADER_STYLE: React.CSSProperties & Record<'--orca-pane-title-bg', string> = {
  '--orca-pane-title-bg': 'var(--chat-canvas)'
}

/** Header strip for a bot group room pane with title, floating group identity pill, and side-panel toggle. */
export function BotGroupPaneHeader({
  group,
  bots,
  title,
  dockSessionKey,
  focused,
  reserveCollapsedSidebarHeaderSpace
}: {
  group: BotGroup | undefined
  bots: readonly Bot[]
  title: string | undefined
  dockSessionKey: string
  focused: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const members = useMemo(() => {
    if (!group) {
      return []
    }
    const byId = new Map(bots.map((bot) => [bot.id, bot]))
    return group.members.flatMap((member) => {
      const foundBot = byId.get(member.botId)
      return foundBot ? [foundBot] : []
    })
  }, [group, bots])
  const documentDark = useDocumentDarkTheme()
  const dockLayout = useAppStoreEntry('chatDockLayoutBySessionId', dockSessionKey)
  const dockVisible = dockLayout?.visible ?? false
  const dockEmpty = !dockLayout?.zones || Object.keys(dockLayout.zones).length === 0
  const dockBareLauncher = dockVisible && dockEmpty && dockLayout?.launcherSummoned === true
  const dockToggleShown = !dockVisible || (dockEmpty && !dockBareLauncher)
  const sidePanelLabel = t('components.native-chat.sidePanel.toggle', 'Side panel')

  const openGroupHome = (): void => {
    if (dockEmpty) {
      appStoreActions.openChatDockKinds(
        dockSessionKey,
        BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS,
        'bot-home'
      )
    } else {
      appStoreActions.openChatDockKind(dockSessionKey, 'bot-home')
    }
  }

  return (
    <div
      className="pane-title-bar z-20 border-b border-chat-composer-border bg-[var(--chat-canvas)]"
      data-chromeless=""
      data-pane-window-header=""
      data-active-pane={focused ? '' : undefined}
      data-pane-title-surface={documentDark ? 'dark' : 'light'}
      data-bot-home-banner-container={group ? '' : undefined}
      style={HEADER_STYLE}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <ChatHeaderSidebarSpacer reserve={reserveCollapsedSidebarHeaderSpace} className="-ml-0.5" />
        {title ? (
          <span className="min-w-0 truncate pl-2 text-sm font-medium text-chat-foreground-faint select-none">
            {title}
          </span>
        ) : null}
        <div className="pane-title-actions flex shrink-0 items-center">
          <NativeChatSettingsButton align="start" variant="chat-tool" size="icon-sm" />
        </div>
      </div>
      {group ? (
        // oxlint-disable-next-line manta/shared-controls -- the pill's fluid container-query layout is owned by data-bot-home-banner CSS, not Button chrome.
        <button
          type="button"
          data-bot-home-banner=""
          aria-label={t('bots.tabs.homeBanner', "Open {{name}}'s page", { name: group.name })}
          onClick={(event) => {
            event.stopPropagation()
            openGroupHome()
          }}
        >
          <span data-bot-home-banner-avatar="" className="inline-flex items-center justify-center">
            <span data-bot-home-banner-faces="" className="inline-flex items-center justify-center">
              <BotGroupFaces
                faces={botGroupFaces(members, (bot) => bot.id)}
                className="size-8"
                slot={32}
              />
            </span>
          </span>
          <span data-bot-home-banner-name="">{group.name}</span>
        </button>
      ) : null}
      <div className="pane-title-actions ml-auto flex shrink-0 items-center gap-0">
        {dockToggleShown ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="chat-tool"
                size="icon-sm"
                aria-label={sidePanelLabel}
                aria-pressed={false}
                onClick={(event) => {
                  event.stopPropagation()
                  if (dockEmpty) {
                    appStoreActions.openChatDockKinds(
                      dockSessionKey,
                      BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS,
                      'bot-home'
                    )
                  } else {
                    appStoreActions.setChatDockVisible(dockSessionKey, true)
                  }
                }}
              >
                <PanelRight className="size-4 -scale-x-100" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {sidePanelLabel}
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </div>
  )
}
