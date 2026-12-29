import {
  Chat as MessageSquarePlus,
  SquareSplitVertical,
  Terminal as SquareTerminal,
  X
} from '@phosphor-icons/react'
import type { ManagedPane } from '@/lib/pane-manager/pane-manager-types'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { makePaneKey } from '../../../../../shared/workspace-layout/stable-pane-id'
import { NativeChatSettingsButton } from '../../native-chat/appearance/NativeChatSettingsButton'
import { SessionSplitPaneExpandButton } from '../../tab-group/split-view/SessionSplitPaneControls'
import { TerminalPaneResumeInChatButton } from '../chat/TerminalPaneResumeInChatButton'
import { TerminalPaneSidePanelToggle } from './TerminalPaneSidePanelToggle'

export function TerminalPaneHeaderActions({
  tabId,
  worktreeId,
  pane,
  title,
  isActivePane,
  isSessionHeader,
  hasSessionDock,
  splitGroupId,
  showPaneActions,
  showSplitButton,
  showCloseButton,
  closeLabel,
  splitRightLabel,
  canShowTerminal,
  onShowTerminal,
  canResumeInNewNativeChat,
  canContinueAgentSessionInNewSession,
  onContinueAgentSessionInNewSession,
  onSplitPane,
  onRemoveTitle,
  onClosePane
}: {
  tabId: string
  worktreeId: string
  pane: ManagedPane
  title: string | undefined
  isActivePane: boolean
  isSessionHeader: boolean
  hasSessionDock: boolean
  splitGroupId?: string
  showPaneActions: boolean
  showSplitButton: boolean
  showCloseButton: boolean
  closeLabel: string
  splitRightLabel: string
  canShowTerminal?: boolean
  onShowTerminal?: () => void
  canResumeInNewNativeChat?: boolean
  canContinueAgentSessionInNewSession?: boolean
  onContinueAgentSessionInNewSession?: (pane: ManagedPane) => void
  onSplitPane: (pane: ManagedPane, direction: 'vertical' | 'horizontal') => void
  onRemoveTitle: (paneId: number) => void
  onClosePane: (paneId: number) => void
}): React.JSX.Element {
  const t = useTranslate()
  const buttonSize = isSessionHeader ? 'icon-sm' : 'icon-xs'
  const iconClass = isSessionHeader ? 'size-3.5' : 'size-3'

  return (
    <div className="pane-title-actions flex shrink-0 items-center">
      {showPaneActions && canContinueAgentSessionInNewSession && isActivePane ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size={buttonSize}
              aria-label={t(
                'components.agentSessionContinuation.handOffToAnotherAgent',
                'Hand off to agent'
              )}
              onClick={(event) => {
                event.stopPropagation()
                onContinueAgentSessionInNewSession?.(pane)
              }}
            >
              <MessageSquarePlus className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {t('components.agentSessionContinuation.handOffToAnotherAgent', 'Hand off to agent')}
          </TooltipContent>
        </Tooltip>
      ) : null}
      {showPaneActions && canShowTerminal && isActivePane ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size={buttonSize}
              aria-label={t('components.native-chat.toggle.showTerminal', 'Show terminal')}
              onClick={(event) => {
                event.stopPropagation()
                onShowTerminal?.()
              }}
            >
              <SquareTerminal className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {t('components.native-chat.toggle.showTerminal', 'Show terminal')}
          </TooltipContent>
        </Tooltip>
      ) : showPaneActions && canResumeInNewNativeChat && isActivePane ? (
        <TerminalPaneResumeInChatButton
          tabId={tabId}
          worktreeId={worktreeId}
          paneKey={makePaneKey(tabId, pane.leafId)}
          size={buttonSize}
          iconClassName={iconClass}
        />
      ) : null}
      {showPaneActions && showSplitButton ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size={buttonSize}
              data-contextual-tour-target={isActivePane ? 'terminal-pane-split-target' : undefined}
              aria-label={splitRightLabel}
              onClick={(event) => {
                event.stopPropagation()
                onSplitPane(pane, 'vertical')
              }}
            >
              <SquareSplitVertical className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {splitRightLabel}
          </TooltipContent>
        </Tooltip>
      ) : null}
      {showPaneActions && title ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title-close"
              size={buttonSize}
              onClick={(event) => {
                event.stopPropagation()
                onRemoveTitle(pane.id)
              }}
              aria-label={t(
                'auto.components.terminal.pane.TerminalPane.f984ab2a30',
                'Remove pane title: {{value0}}',
                { value0: title }
              )}
            >
              <X className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {t('auto.components.terminal.pane.TerminalPane.ac112e9036', 'Remove title')}
          </TooltipContent>
        </Tooltip>
      ) : null}
      {showPaneActions && showCloseButton ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title-close"
              size={buttonSize}
              onClick={(event) => {
                event.stopPropagation()
                onClosePane(pane.id)
              }}
              aria-label={closeLabel}
            >
              <X className={iconClass} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {closeLabel}
          </TooltipContent>
        </Tooltip>
      ) : null}
      {showPaneActions && canShowTerminal && isActivePane ? <NativeChatSettingsButton /> : null}
      {splitGroupId && isActivePane ? (
        <SessionSplitPaneExpandButton worktreeId={worktreeId} groupId={splitGroupId} />
      ) : null}
      {isActivePane && hasSessionDock ? <TerminalPaneSidePanelToggle /> : null}
    </div>
  )
}
