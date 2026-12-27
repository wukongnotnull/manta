import { useContext } from 'react'
import { ListBullets as LayoutList, SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import { useAppStoreEntry, useAppStoreFields } from '@/store/use-app-store-keys'
import { useShallow } from '@/store/shallow'
import type { NativeChatTabSession } from '../../../tab-bar/session-actions/tab-session-history-switch'
import { useDocumentDarkTheme } from '@/hooks/theme/use-document-dark-theme'
import { useNativeChatActivityOpen } from '../../activity/native-chat-activity-open'
import { NativeChatViewTabContext } from '../ownership/native-chat-view-memory'
import { appStoreActions } from '@/store/actions'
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
import {
  WORKSPACE_SPLIT_KEYS,
  hasSplitPanes,
  selectExpandedGroupId,
  selectSplitColumns
} from '@/lib/workspace/split-view/workspace-split-selectors'
import {
  SessionSplitPaneExpandButton,
  SessionSplitPaneTitle
} from '../../../tab-group/split-view/SessionSplitPaneControls'
import { NativeChatStartedInStrip } from '../NativeChatStartedInStrip'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'
import { resolveTabGroupEdgesById } from '../../../tab-group/panel/tab-group-frame'
import { isPersonWorkspaceKey } from '../../../../../../shared/workspace/identity/person-workspace-key'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'

const HEADER_STYLE: React.CSSProperties & Record<'--orca-pane-title-bg', string> = {
  '--orca-pane-title-bg': 'var(--chat-canvas)'
}

export function NativeChatPaneHeader({
  tabId,
  worktreeId,
  groupId,
  nativeChat,
  focused,
  colorScheme
}: {
  tabId: string
  worktreeId: string
  groupId?: string
  nativeChat: NativeChatTabSession
  focused: boolean
  colorScheme: React.CSSProperties['colorScheme']
}): React.JSX.Element {
  const t = useTranslate()
  const tabHostId = useAppStoreEntry(
    'unifiedTabsByWorktree',
    worktreeId,
    (value) => value?.find((entry) => entry.id === tabId)?.executionHostId
  )
  const bot = useBotForChatTab(worktreeId, tabHostId)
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
  const [activityOpen, setActivityOpen] = useNativeChatActivityOpen()
  const dockSessionKey = useContext(NativeChatViewTabContext)?.conversation ?? null
  const dockLayout = useAppStoreEntry('chatDockLayoutBySessionId', dockSessionKey)
  const dockVisible = dockLayout?.visible ?? false
  const dockEmpty = !dockLayout?.zones || Object.keys(dockLayout.zones).length === 0
  const dockBareLauncher = dockVisible && dockEmpty && dockLayout?.launcherSummoned === true
  const dockToggleShown = dockSessionKey !== null && (!dockVisible || dockEmpty)
  const { inSplit, reserveCollapsedSidebarHeaderSpace } = useAppStoreFields(
    ['groupsByWorktree', 'layoutByWorktree', 'sidebarOpen', ...WORKSPACE_SPLIT_KEYS],
    useShallow((state) => {
      const columns = selectSplitColumns(state)
      const leadingWorkspaceId =
        columns.length > 0 && selectExpandedGroupId(state) === null
          ? columns[0]?.workspaceId
          : state.activeWorktreeId
      const edges = groupId
        ? resolveTabGroupEdgesById(state.layoutByWorktree[worktreeId]).get(groupId)
        : undefined
      return {
        inSplit: hasSplitPanes(state, worktreeId),
        reserveCollapsedSidebarHeaderSpace:
          !state.sidebarOpen &&
          !isPersonWorkspaceKey(worktreeId) &&
          worktreeId !== FLOATING_TERMINAL_WORKTREE_ID &&
          leadingWorkspaceId === worktreeId &&
          edges?.top === true &&
          edges?.left === true
      }
    })
  )
  const activityLabel = t('components.native-chat.activity.toggle', 'Activity panel')
  const sidePanelLabel = t('components.native-chat.sidePanel.toggle', 'Side panel')
  const documentDark = useDocumentDarkTheme()
  const light = colorScheme ? colorScheme === 'light' : !documentDark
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
      data-pane-window-header=""
      data-active-pane={focused ? '' : undefined}
      data-pane-title-surface={light ? 'light' : 'dark'}
      style={HEADER_STYLE}
    >
      {homeOf !== null && bot ? (
        <BotHomeBanner bot={bot} note={homeNote} opensPage={sharedHost === null} />
      ) : null}
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {reserveCollapsedSidebarHeaderSpace ? (
          <CollapsedSidebarHeaderSpacer className="-ml-0.5" />
        ) : null}
        {inSplit && groupId ? (
          <SessionSplitPaneTitle
            worktreeId={worktreeId}
            groupId={groupId}
            tabId={tabId}
            title={sessionTitle ?? ''}
          />
        ) : sessionTitle ? (
          <span className="min-w-0 truncate pl-2 text-sm font-medium text-chat-foreground-faint select-none">
            {sessionTitle}
          </span>
        ) : null}
        <div className="pane-title-actions flex shrink-0 items-center">
          <NativeChatSettingsButton align="start" variant="chat-tool" size="icon-sm" />
        </div>
      </div>
      <div className="pane-title-actions ml-auto flex shrink-0 items-center gap-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={activityLabel}
              aria-pressed={activityOpen}
              data-native-chat-activity-toggle=""
              onClick={(event) => {
                event.stopPropagation()
                setActivityOpen((open) => !open)
              }}
            >
              <LayoutList className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {activityLabel}
          </TooltipContent>
        </Tooltip>
        {inSplit && groupId ? (
          <SessionSplitPaneExpandButton worktreeId={worktreeId} groupId={groupId} />
        ) : null}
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
                  appStoreActions.setChatDockVisible(dockSessionKey, !dockBareLauncher)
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
  colorScheme: React.CSSProperties['colorScheme']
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
        />
      ) : null}
      <NativeChatStartedInStrip ownerWorktreeId={worktreeId} belowFloatingHeader={headerVisible} />
    </>
  )
}
