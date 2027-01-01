import { selectVisibleAppView, visibleAppViewKeys } from '@/lib/workspace/visible-app-view'
import React, { useCallback } from 'react'
import { Terminal as SquareTerminal, ChatCircle } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  setNewSessionDraftLaunchSurface,
  useNewSessionDraftSelection
} from '@/components/new-session/new-session-draft-store'
import { useCounterLaunchSurface } from '@/components/new-session/launch-surface-hooks'

/** Counter-mode quick launch: terminal when agents default to chat, chat when they default to terminal. */
export function SidebarTerminalSessionLauncher(): React.JSX.Element {
  const t = useTranslate()
  const activeView = useAppStoreFields(visibleAppViewKeys, selectVisibleAppView)
  const launchSurface = useNewSessionDraftSelection().launchSurface
  const counterSurface = useCounterLaunchSurface()
  const modeActive = activeView === 'new-session' && launchSurface === counterSurface
  const label =
    counterSurface === 'terminal'
      ? t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
      : t('sidebar.projectSessions.newChatSession', 'New chat session')

  const handleClick = useCallback(() => {
    setNewSessionDraftLaunchSurface(counterSurface)
    appStoreActions.openNewSessionView()
  }, [counterSurface])

  return (
    <span className="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="muted-field-icon"
            size="icon-xs"
            type="button"
            aria-label={label}
            aria-pressed={modeActive}
            onClick={handleClick}
          >
            {counterSurface === 'terminal' ? (
              <SquareTerminal className="size-3.5" />
            ) : (
              <ChatCircle className="size-3.5" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {label}
        </TooltipContent>
      </Tooltip>
    </span>
  )
}
