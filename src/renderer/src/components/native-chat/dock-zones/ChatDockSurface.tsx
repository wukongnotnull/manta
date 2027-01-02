import { useContext, useEffect, useMemo, useRef } from 'react'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { useAppStoreEntry, useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useRuntimeHostStatusSelector } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import {
  resolveClientCreationActionPolicy,
  runtimeHostsPagesOnThisDesktop
} from '@/lib/workspace/creation/surface-policy/client-creation-action-policy'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { sharedBotHostFor } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../shared/workspace/identity/floating-workspace-id'
import {
  BOT_CHAT_DEFAULT_SIDE_PANEL_KINDS,
  BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS,
  NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS,
  type NativeChatSidePanelKind
} from '../side-panel/native-chat-side-panel-kinds'
import { useBotForWorkspace, useBotGroupForWorkspace } from '../../bots/bot-workspace'
import {
  closeNativeChatSidePanelBrowsers,
  navigateNativeChatSidePanelBrowser
} from '../side-panel/browser/native-chat-side-panel-browser'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import { SidePanelLauncher } from '../side-panel/NativeChatSidePanelLauncher'
import {
  BackgroundTaskPanelContext,
  OpenBackgroundTaskContext,
  ReportTerminalTranscriptContext,
  useBackgroundTaskDock,
  type BackgroundTaskPanel
} from '../side-panel/background-tasks/native-chat-background-task-transcript'
import { appStoreActions } from '@/store/actions'
import {
  DOCK_ZONE_IDS,
  EMPTY_CHAT_DOCK_LAYOUT,
  shouldShowDockLauncher,
  type ChatDockLayout,
  type DockZoneId
} from './chat-dock-layout-state'
import { ExtensionTabLayer } from './ExtensionTabLayer'
import { DockZone } from './DockZone'
import {
  ChatDockCoversLeadingCornerContext,
  dockLeadingCornerZone
} from './chat-dock-leading-corner'
import { DockZoneResizer } from './DockZoneResizer'
import { DockZoneNewTabMenu, DockZoneWindowButtons } from './DockZoneHeaderControls'
import { dockZoneLabel } from './DockZoneTabButton'
import {
  CHAT_RESERVED_MIN_HEIGHT,
  CHAT_RESERVED_MIN_WIDTH,
  dockZoneBasis,
  dockZoneMinSize,
  isBandZone
} from './dock-zone-sizing'
import { useTranslate } from '@/i18n/use-translate'
import { useDockZoneFileCoordination } from './DockZoneContent'
import { registerChatDockFileOpener } from './chat-dock-file-open'
import { registerChatDockWebOpener } from './chat-dock-web-open'

function useAvailableDockKinds(worktreeId: string | null): readonly NativeChatSidePanelKind[] {
  const bot = useBotForWorkspace(worktreeId)
  const group = useBotGroupForWorkspace(bot ? null : worktreeId)
  const mobileEmulatorEnabled = useAppStoreKey(
    'settings',
    (settings) => settings?.mobileEmulatorEnabled !== false
  )
  const floatingWorkspace = worktreeId === FLOATING_TERMINAL_WORKTREE_ID
  const emulatorEnvironmentId = useAppStoreFields(workspaceOwnerKeys, (state) =>
    floatingWorkspace ? null : runtimeEnvironmentIdOrLocalUnlessTwin(state, worktreeId)
  )
  const emulatorHostStatus = useRuntimeHostStatusSelector(
    emulatorEnvironmentId,
    (entry) => entry?.status ?? null
  )
  const settings = useAppStoreKey('settings')
  const runtimeEnvironments = useAppStoreKey('runtimeEnvironments')
  const emulatorStatusMap = useMemo(
    () =>
      emulatorEnvironmentId === null
        ? new Map<string, { status: typeof emulatorHostStatus }>()
        : new Map([[emulatorEnvironmentId, { status: emulatorHostStatus }]]),
    [emulatorEnvironmentId, emulatorHostStatus]
  )
  const mobileEmulatorCreationEnabled = useMemo(() => {
    if (!worktreeId) {
      return false
    }
    const policy = resolveClientCreationActionPolicy({
      surface: isPairedWebClientWindow() ? 'paired-web' : 'electron',
      runtimeStatus: emulatorHostStatus,
      floatingWorkspace,
      runtimeHostsPagesOnThisDesktop:
        emulatorEnvironmentId !== null &&
        runtimeHostsPagesOnThisDesktop(
          { runtimeEnvironments, settings },
          emulatorEnvironmentId,
          emulatorStatusMap
        ),
      sharedWorkspaceHost:
        emulatorEnvironmentId !== null &&
        sharedBotHostFor({ kind: 'environment', environmentId: emulatorEnvironmentId }) !== null
    })
    return policy['mobile-emulator'].state === 'enabled'
  }, [
    worktreeId,
    floatingWorkspace,
    emulatorEnvironmentId,
    emulatorHostStatus,
    runtimeEnvironments,
    settings,
    emulatorStatusMap
  ])
  return useMemo(() => {
    const standard = NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS.filter(
      (kind) => kind !== 'emulator' || (mobileEmulatorEnabled && mobileEmulatorCreationEnabled)
    )
    if (bot) {
      return [...BOT_CHAT_DEFAULT_SIDE_PANEL_KINDS, ...standard.filter((kind) => kind !== 'files')]
    }
    if (group) {
      return [...BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS, ...standard.filter((kind) => kind !== 'files')]
    }
    return standard
  }, [bot, group, mobileEmulatorCreationEnabled, mobileEmulatorEnabled])
}

function allDockTabs(layout: ChatDockLayout) {
  return DOCK_ZONE_IDS.flatMap((zone) => layout.zones[zone]?.tabs ?? [])
}

/** The corner zone hosts the master hide button: top first, then right, then side. */
function cornerZone(layout: ChatDockLayout): DockZoneId | null {
  for (const zone of ['top', 'right', 'side'] as const) {
    if (layout.zones[zone]) {
      return zone
    }
  }
  return null
}

/**
 * The chat pane's five-zone dock: top/bottom bands span the pane, left/side/right stack in the
 * middle row beside the conversation. Zones with no tab render nothing; hiding the master switch
 * keeps every zone mounted so terminal and browser guests survive.
 */
export function ChatDockSurface({
  sessionKey,
  terminalTabId,
  worktreeId,
  paneKey,
  backgroundTaskInventory,
  taskPanel = null,
  reserveCollapsedSidebarHeaderSpace = false,
  children
}: {
  sessionKey: string
  terminalTabId?: string
  worktreeId: string | null
  paneKey?: string | null
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
  taskPanel?: BackgroundTaskPanel | null
  /** The surface's top-left corner lies under the collapsed sidebar's floating controls. */
  reserveCollapsedSidebarHeaderSpace?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const layout = useAppStoreEntry('chatDockLayoutBySessionId', sessionKey) ?? EMPTY_CHAT_DOCK_LAYOUT
  const ownerTabId = useContext(NativeChatViewTabContext)?.tabId ?? null
  const availableKinds = useAvailableDockKinds(worktreeId)
  const coordination = useDockZoneFileCoordination(worktreeId)
  const surfaceRef = useRef<HTMLDivElement | null>(null)
  const rowRef = useRef<HTMLDivElement | null>(null)
  const launcherRef = useRef<HTMLElement | null>(null)

  const tabs = allDockTabs(layout)
  const tasks = useBackgroundTaskDock(
    sessionKey,
    taskPanel,
    Boolean(terminalTabId),
    tabs.some((tab) => tab.kind === 'background-tasks')
  )
  const browserOpen = tabs.some((tab) => tab.kind === 'browser')
  const browserWasOpen = useRef(browserOpen)
  useEffect(() => {
    if (browserWasOpen.current && !browserOpen) {
      closeNativeChatSidePanelBrowsers({ ownerSessionKey: sessionKey, ownerTabId })
    }
    browserWasOpen.current = browserOpen
  }, [browserOpen, ownerTabId, sessionKey])

  const filesOpen = tabs.some((tab) => tab.kind === 'files')
  const markdownOpen = tabs.some((tab) => tab.kind === 'markdown')
  const { resetForClosedTabs } = coordination
  useEffect(() => {
    resetForClosedTabs(filesOpen, markdownOpen)
  }, [filesOpen, markdownOpen, resetForClosedTabs])

  const { canPreviewFiles, setFilePreview } = coordination
  const fileOpenerKey = ownerTabId ?? sessionKey
  useEffect(() => {
    if (!fileOpenerKey || !canPreviewFiles) {
      return
    }
    return registerChatDockFileOpener(fileOpenerKey, (filePath, fileWorktreeId) => {
      if (fileWorktreeId !== worktreeId) {
        return false
      }
      setFilePreview({ path: filePath, kept: false })
      appStoreActions.openChatDockKind(sessionKey, 'files')
      return true
    })
  }, [canPreviewFiles, fileOpenerKey, sessionKey, setFilePreview, worktreeId])

  // Terminal-backed chats share the terminal's dock and have no NativeChatViewTabContext.
  const webOpenerKey = ownerTabId ?? terminalTabId
  useEffect(() => {
    if (!webOpenerKey || !worktreeId) {
      return
    }
    return registerChatDockWebOpener(webOpenerKey, (url, linkWorktreeId) => {
      if (linkWorktreeId !== worktreeId) {
        return false
      }
      try {
        if (
          !navigateNativeChatSidePanelBrowser(
            worktreeId,
            { ownerTabId, ownerSessionKey: sessionKey },
            url
          )
        ) {
          return false
        }
      } catch {
        return false
      }
      appStoreActions.setChatDockExpandedZone(sessionKey, null)
      appStoreActions.openChatDockKind(sessionKey, 'browser')
      return true
    })
  }, [ownerTabId, sessionKey, webOpenerKey, worktreeId])

  const corner = cornerZone(layout)
  const launcher = shouldShowDockLauncher(layout)
  // Why: an expanded zone hides the chat, so one that draws nothing must not count.
  const expandedZone =
    layout.visible && layout.expandedZone !== null && layout.zones[layout.expandedZone]
      ? layout.expandedZone
      : null
  const leadingZone = dockLeadingCornerZone(layout, expandedZone)
  const openZones = DOCK_ZONE_IDS.filter((zone) => layout.zones[zone])
  const minSizeOf = (zone: DockZoneId): string =>
    dockZoneMinSize(zone, openZones.filter((open) => isBandZone(open) === isBandZone(zone)).length)
  const launcherBasis = dockZoneBasis('side', layout.sizes.side)
  const launcherResizeLabel = t(
    'components.native-chat.dockZones.resize',
    'Resize {{zone}} and chat',
    {
      zone: dockZoneLabel(t, 'side')
    }
  )

  const renderZone = (zone: DockZoneId): React.JSX.Element | null => {
    const zoneState = layout.zones[zone]
    if (!zoneState) {
      return null
    }
    const expanded = expandedZone === zone
    const hiddenByExpand = expandedZone !== null && !expanded
    return (
      <div key={zone} style={{ display: hiddenByExpand || !layout.visible ? 'none' : 'contents' }}>
        <DockZone
          zone={zone}
          zoneState={zoneState}
          layout={layout}
          sessionKey={sessionKey}
          worktreeId={worktreeId}
          paneKey={paneKey ?? tasks.panel?.transcript?.paneKey}
          backgroundTaskInventory={backgroundTaskInventory}
          availableKinds={availableKinds}
          coordination={coordination}
          containerRef={zone === 'top' || zone === 'bottom' ? surfaceRef : rowRef}
          zoneVisible={layout.visible && !hiddenByExpand}
          expanded={expanded}
          showHideButton={corner === zone}
          minSize={minSizeOf(zone)}
          reserveLeadingSpace={reserveCollapsedSidebarHeaderSpace && leadingZone === zone}
        />
      </div>
    )
  }

  const surface = (
    <div
      ref={surfaceRef}
      className="relative flex min-h-0 min-w-0 flex-1 flex-col"
      data-chat-dock-session={sessionKey}
      data-chat-dock-surface=""
    >
      {renderZone('top')}
      <div
        ref={rowRef}
        className="flex min-h-0 min-w-0 flex-1 flex-row"
        style={{
          minHeight: expandedZone && isBandZone(expandedZone) ? undefined : CHAT_RESERVED_MIN_HEIGHT
        }}
      >
        {renderZone('left')}
        <div
          className={
            expandedZone !== null ? 'hidden' : 'relative flex min-h-0 min-w-0 flex-1 flex-row'
          }
          style={{ minWidth: CHAT_RESERVED_MIN_WIDTH }}
        >
          <ChatDockCoversLeadingCornerContext value={leadingZone !== null}>
            <OpenBackgroundTaskContext value={tasks.openTask}>
              <ReportTerminalTranscriptContext value={tasks.reportTerminalTranscript}>
                <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
              </ReportTerminalTranscriptContext>
            </OpenBackgroundTaskContext>
          </ChatDockCoversLeadingCornerContext>
        </div>
        {launcher && layout.visible ? (
          <aside
            ref={launcherRef}
            aria-label={dockZoneLabel(t, 'side')}
            data-chat-dock-zone="side"
            className="relative flex min-h-0 min-w-0 flex-col border-l border-chat-composer-border bg-chat-canvas"
            style={{
              flex: `0 1 ${launcherBasis}`,
              minWidth: minSizeOf('side')
            }}
          >
            <DockZoneResizer
              zone="side"
              zoneRef={launcherRef}
              containerRef={rowRef}
              setSize={(ratio) => appStoreActions.setChatDockZoneSize(sessionKey, 'side', ratio)}
              label={launcherResizeLabel}
            />
            <div
              role="toolbar"
              aria-label={t('components.native-chat.dockZones.controls', 'Dock zone controls')}
              className="flex h-(--app-header-height) shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-2.5"
            >
              <div className="flex min-w-0 items-center gap-1">
                <DockZoneNewTabMenu
                  sessionKey={sessionKey}
                  zone="side"
                  availableKinds={availableKinds}
                  onOpenKind={(kind) => appStoreActions.openChatDockKind(sessionKey, kind, 'side')}
                />
              </div>
              <DockZoneWindowButtons
                onHide={() => appStoreActions.setChatDockVisible(sessionKey, false)}
              />
            </div>
            <SidePanelLauncher
              sessionKey={sessionKey}
              worktreeId={worktreeId}
              availableKinds={availableKinds}
              onOpenKind={(kind) => appStoreActions.openChatDockKind(sessionKey, kind, 'side')}
            />
          </aside>
        ) : null}
        {renderZone('side')}
        {renderZone('right')}
      </div>
      {renderZone('bottom')}
      {!isPairedWebClientWindow() && tabs.some((tab) => tab.kind === 'extension') && (
        <ExtensionTabLayer
          key={sessionKey}
          layout={layout}
          sessionKey={sessionKey}
          worktreeId={worktreeId}
        />
      )}
    </div>
  )
  return <BackgroundTaskPanelContext value={tasks.panel}>{surface}</BackgroundTaskPanelContext>
}
