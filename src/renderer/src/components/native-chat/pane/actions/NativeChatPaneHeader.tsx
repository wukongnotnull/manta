import { Fragment } from 'react'
import { LayoutList, MessageSquarePlus, PanelRight, SquareSplitVertical } from 'lucide-react'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { agentForksConversations } from '../../../../../../shared/agent-launch/startup/agent-resume-argv'
import type { NativeChatTabSession } from '../../../tab-bar/session-actions/tab-session-history-switch'
import { useDocumentDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { useStructuredChatPaneActions } from './use-structured-chat-pane-actions'
import { NativeChatResumeInCliButton } from './NativeChatResumeInCliButton'
import { useNativeChatActivityOpen } from '../../activity/native-chat-activity-open'
import { useNativeChatSidePanelOpen } from '../../side-panel/native-chat-side-panel-state'
import { useBotForChatTab } from '../../../bots/bot-workspace'
import { BotHomeBanner } from '../../../bots/home-chat/BotHomeBanner'
import { botHomeOfSession, botSharePersonName } from '../../../../../../shared/bots/bot-home-of'
import { useSharedBotHostOf } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import { isHostedBotChatTab } from '../../../../../../shared/bots/bot-home-tab'
import { hostlessChatsAreLocal } from '@/lib/workspace/ownership/recorded-workspace-owner'
import { useBotHomeRuleApplies } from '@/lib/bot-host-status'
import { NativeChatSettingsButton } from '../../appearance/NativeChatSettingsButton'
import type { NativeChatStructuredViewProps } from '../../native-chat-view-types'
import { aiVaultTitleOfSession } from '../../../../../../shared/ai-vault/contracts/ai-vault-session-title'
import type { NativeChatHandOff } from './use-native-chat-hand-off'
import { NativeChatStartedInStrip } from '../NativeChatStartedInStrip'
import { appStoreActions } from '@/store/actions'
import { SidebarToggleIcon } from '@/components/icons/SidebarToggleIcon'

const HEADER_STYLE: React.CSSProperties & Record<'--orca-pane-title-bg', string> = {
  '--orca-pane-title-bg': 'var(--chat-canvas)'
}

export type NativeChatHeaderHandOff = { open: () => void; disabled: boolean }

export function NativeChatPaneHeader({
  tabId,
  worktreeId,
  groupId,
  nativeChat,
  focused,
  colorScheme,
  handOff
}: {
  tabId: string
  worktreeId: string
  groupId: string
  nativeChat: NativeChatTabSession
  focused: boolean
  colorScheme: React.CSSProperties['colorScheme']
  handOff?: NativeChatHeaderHandOff
}): React.JSX.Element {
  const t = useTranslate()
  const actions = useStructuredChatPaneActions(tabId, worktreeId, groupId)
  const tabHostId = useAppStoreEntry(
    'unifiedTabsByWorktree',
    worktreeId,
    (value) => value?.find((entry) => entry.id === tabId)?.executionHostId
  )
  const bot = useBotForChatTab(worktreeId, tabHostId)
  // A bot's chats stay native chats.
  const onBotPage = bot !== null
  const homeRule = useBotHomeRuleApplies(bot)
  const sessionTitle = useAppStoreEntry('unifiedTabsByWorktree', worktreeId, (tabs) => {
    const tab = tabs?.find((entry) => entry.id === tabId)
    if (!tab) {
      return null
    }
    const vault = aiVaultTitleOfSession(
      tab.aiVaultTitle,
      nativeChat.agent ?? null,
      nativeChat.sessionId
    )
    return tab.customLabel ?? vault?.title ?? tab.generatedLabel ?? tab.label ?? null
  })
  const hostedChat = useAppStore((state) => {
    const tab = state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === tabId)
    return Boolean(
      state.workspaceSessionReady &&
      tab &&
      tab.entityId === nativeChat.sessionId &&
      isHostedBotChatTab(tab, bot, hostlessChatsAreLocal(state, worktreeId))
    )
  })
  const continueInTerminalShown = useAppStoreKey(
    'settings',
    (settings) => settings?.nativeChatContinueInTerminalButton !== false
  )
  const rightSidebarOpen = useAppStoreKey('rightSidebarOpen')
  const [activityOpen, setActivityOpen] = useNativeChatActivityOpen()
  const [sidePanelOpen, setSidePanelOpen] = useNativeChatSidePanelOpen()
  const activityLabel = t('components.native-chat.activity.toggle', 'Activity panel')
  const sidePanelLabel = t('components.native-chat.sidePanel.toggle', 'Side panel')
  const documentDark = useDocumentDarkTheme()
  const light = colorScheme ? colorScheme === 'light' : !documentDark
  const split = t('components.native-chat.splitRight', 'Split Right')
  const splitShortcutCombos = useShortcutKeyComboDetails('terminal.splitRight')
  const handOffLabel = t(
    'components.agentSessionContinuation.handOffToAnotherAgent',
    'Hand off to agent'
  )
  const rightSidebarLabel = t(
    'auto.components.right.sidebar.index.e8e2e4ce74',
    'Toggle right sidebar'
  )
  // Whose Home this chat is: on a shared agent the Home slot is the viewer's own.
  const homeOf = hostedChat && homeRule && bot ? botHomeOfSession(bot, nativeChat.sessionId) : null
  const sharedHost = useSharedBotHostOf(bot?.hostId ?? LOCAL_EXECUTION_HOST_ID)
  const homeNote =
    homeOf === null || !bot
      ? undefined
      : homeOf !== 'owner'
        ? t('bots.chats.personHome', '{{name}}’s Home', {
            name: botSharePersonName(bot, homeOf.accountId)
          })
        : sharedHost
          ? t('bots.share.sharedBy', 'Shared by {{name}}', { name: sharedHost.ownerName })
          : undefined
  return (
    <div
      className="pane-title-bar z-20 border-b border-chat-composer-border"
      data-chromeless=""
      data-active-pane={focused ? '' : undefined}
      data-pane-title-surface={light ? 'light' : 'dark'}
      style={HEADER_STYLE}
    >
      {homeOf !== null && bot ? (
        <BotHomeBanner bot={bot} note={homeNote} opensPage={sharedHost === null} />
      ) : null}
      {sessionTitle ? (
        <span className="min-w-0 flex-1 truncate pl-2 text-sm font-medium text-chat-foreground-faint select-none">
          {sessionTitle}
        </span>
      ) : null}
      <div className="pane-title-actions ml-auto flex shrink-0 items-center gap-0">
        {handOff && focused ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="pane-title"
                size="icon-xs"
                aria-label={handOffLabel}
                disabled={handOff.disabled}
                onClick={(event) => {
                  event.stopPropagation()
                  handOff.open()
                }}
              >
                <MessageSquarePlus className="size-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {handOffLabel}
            </TooltipContent>
          </Tooltip>
        ) : null}
        {continueInTerminalShown &&
        !onBotPage &&
        nativeChat.agent &&
        agentForksConversations(nativeChat.agent) ? (
          <NativeChatResumeInCliButton
            tabId={tabId}
            worktreeId={worktreeId}
            nativeChat={nativeChat}
          />
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size="icon-xs"
              aria-label={split}
              data-contextual-tour-target={focused ? 'chat-pane-split-target' : undefined}
              onClick={(event) => {
                event.stopPropagation()
                actions.onSplitRight()
              }}
            >
              <SquareSplitVertical className="size-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            <span className="inline-flex items-center gap-1.5">
              <span>
                {split}
                {splitShortcutCombos.length > 0 ? ': ' : null}
              </span>
              {splitShortcutCombos.map((shortcut, index) => (
                <Fragment key={JSON.stringify([shortcut.keys, shortcut.doubleTap])}>
                  {index > 0 ? <span>{', '}</span> : null}
                  <ShortcutKeyCombo
                    keys={shortcut.keys}
                    doubleTap={shortcut.doubleTap}
                    className="gap-0.5"
                    keyCapClassName="min-w-0 border-background/30 bg-background/10 px-1 py-0 text-3xs text-background shadow-none"
                    separatorClassName="mx-0 text-3xs text-background/70"
                  />
                </Fragment>
              ))}
            </span>
          </TooltipContent>
        </Tooltip>
        <NativeChatSettingsButton />
        {!sidePanelOpen ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="pane-title"
                size="icon-xs"
                aria-label={sidePanelLabel}
                aria-pressed={false}
                onClick={(event) => {
                  event.stopPropagation()
                  setSidePanelOpen(true)
                }}
              >
                <PanelRight className="size-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {sidePanelLabel}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size="icon-xs"
              aria-label={activityLabel}
              aria-pressed={activityOpen}
              onClick={(event) => {
                event.stopPropagation()
                setActivityOpen((open) => !open)
              }}
            >
              <LayoutList className="size-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {activityLabel}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size="icon-xs"
              aria-label={rightSidebarLabel}
              aria-pressed={rightSidebarOpen}
              onClick={(event) => {
                event.stopPropagation()
                appStoreActions.toggleRightSidebar()
              }}
            >
              <SidebarToggleIcon side="right" size={12} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {rightSidebarLabel}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}

export function nativeChatPaneHeader(
  view: Pick<
    NativeChatStructuredViewProps,
    | 'tabId'
    | 'groupId'
    | 'sessionId'
    | 'agent'
    | 'isVisible'
    | 'isFocusedGroup'
    | 'contextMenuActions'
  >,
  worktreeId: string | null,
  colorScheme: React.CSSProperties['colorScheme'],
  handOff?: NativeChatHandOff
): React.JSX.Element | null {
  const headerVisible = Boolean(
    view.isVisible && worktreeId && view.groupId && !view.contextMenuActions
  )
  return (
    <>
      {view.isVisible && worktreeId && view.groupId && !view.contextMenuActions ? (
        <NativeChatPaneHeader
          tabId={view.tabId}
          worktreeId={worktreeId}
          groupId={view.groupId}
          nativeChat={{ sessionId: view.sessionId, agent: view.agent }}
          focused={view.isFocusedGroup}
          colorScheme={colorScheme}
          handOff={
            handOff?.available
              ? { open: handOff.open, disabled: handOff.preparing || handOff.dialog !== null }
              : undefined
          }
        />
      ) : null}
      <NativeChatStartedInStrip ownerWorktreeId={worktreeId} belowFloatingHeader={headerVisible} />
    </>
  )
}
