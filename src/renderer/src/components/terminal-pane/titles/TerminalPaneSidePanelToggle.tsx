import { SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { isDockOnScreen } from '../../native-chat/dock-zones/chat-dock-layout-state'
import { useTerminalSessionDock } from './terminal-session-dock-context'

/** Session-level dock panel toggle for terminal panes, mirroring the chat pane header's. */
export function TerminalPaneSidePanelToggle(): React.JSX.Element | null {
  const t = useTranslate()
  const sessionDock = useTerminalSessionDock()
  const sessionKey = sessionDock?.sessionKey ?? null
  const layout = useAppStoreEntry('chatDockLayoutBySessionId', sessionKey)
  if (!sessionKey || isDockOnScreen(layout)) {
    return null
  }
  const label = t('components.native-chat.sidePanel.toggle', 'Side panel')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="pane-title"
          size="icon-sm"
          aria-label={label}
          aria-pressed={false}
          onClick={(event) => {
            event.stopPropagation()
            appStoreActions.setChatDockVisible(sessionKey, true)
          }}
        >
          <PanelRight className="size-4 -scale-x-100" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
