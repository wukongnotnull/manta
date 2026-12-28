import { SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDocumentDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { NativeChatSettingsButton } from '../native-chat/appearance/NativeChatSettingsButton'
import { ChatHeaderSidebarSpacer } from '../native-chat/dock-zones/chat-dock-leading-corner'
import { BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS } from '../native-chat/side-panel/native-chat-side-panel-kinds'

const HEADER_STYLE: React.CSSProperties & Record<'--orca-pane-title-bg', string> = {
  '--orca-pane-title-bg': 'var(--chat-canvas)'
}

/** Header strip for a bot group room pane with title, appearance settings, and side-panel toggle. */
export function BotGroupPaneHeader({
  title,
  dockSessionKey,
  focused,
  reserveCollapsedSidebarHeaderSpace
}: {
  title: string | undefined
  dockSessionKey: string
  focused: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const documentDark = useDocumentDarkTheme()
  const dockLayout = useAppStoreEntry('chatDockLayoutBySessionId', dockSessionKey)
  const dockVisible = dockLayout?.visible ?? false
  const dockEmpty = !dockLayout?.zones || Object.keys(dockLayout.zones).length === 0
  const dockBareLauncher = dockVisible && dockEmpty && dockLayout?.launcherSummoned === true
  const dockToggleShown = !dockVisible || (dockEmpty && !dockBareLauncher)
  const sidePanelLabel = t('components.native-chat.sidePanel.toggle', 'Side panel')

  return (
    <div
      className="pane-title-bar z-20 border-b border-chat-composer-border"
      data-chromeless=""
      data-pane-window-header=""
      data-active-pane={focused ? '' : undefined}
      data-pane-title-surface={documentDark ? 'dark' : 'light'}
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
