import { useContext, useEffect, useMemo, useRef } from 'react'
import { Maximize2, Minimize2, PanelRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel,
  type NativeChatSidePanelKind
} from '../side-panel/native-chat-side-panel-kinds'
import { closeNativeChatSidePanelTerminals } from '../side-panel/terminal/native-chat-side-panel-terminal'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import type { ChatDockLayout, DockZoneState, DockZoneId } from './chat-dock-layout-state'
import { DockZoneContent, type DockZoneFileCoordination } from './DockZoneContent'
import { DockZoneResizer } from './DockZoneResizer'
import { DockZoneTabButton, dockZoneLabel } from './DockZoneTabButton'
import { dockZoneDefaultBasis } from './dock-zone-sizing'

export function useDockZoneCloseActions(
  sessionKey: string,
  zone: DockZoneId,
  zoneState: DockZoneState | undefined
): {
  closeTab: (tabId: string) => void
  closeOtherTabs: (tabId: string) => void
  closeAllTabs: () => void
} {
  const ownerTabId = useContext(NativeChatViewTabContext)?.tabId ?? null
  return useMemo(() => {
    const owner = { ownerSessionKey: sessionKey, ownerTabId }
    const isTerminal = (tabId: string): boolean =>
      zoneState?.tabs.find((tab) => tab.id === tabId)?.kind === 'terminal'
    const otherTerminalOpen = (tabId: string): boolean =>
      zoneState?.tabs.some((tab) => tab.kind === 'terminal' && tab.id !== tabId) === true
    const anyTerminalOpen = zoneState?.tabs.some((tab) => tab.kind === 'terminal') === true
    return {
      closeTab: (tabId) => {
        if (isTerminal(tabId)) {
          closeNativeChatSidePanelTerminals({
            owner,
            onAllClosed: () => appStoreActions.closeChatDockTab(sessionKey, tabId)
          })
          return
        }
        appStoreActions.closeChatDockTab(sessionKey, tabId)
      },
      closeOtherTabs: (tabId) => {
        if (otherTerminalOpen(tabId)) {
          closeNativeChatSidePanelTerminals({
            owner,
            onAllClosed: () => appStoreActions.closeOtherChatDockTabs(sessionKey, tabId)
          })
          return
        }
        appStoreActions.closeOtherChatDockTabs(sessionKey, tabId)
      },
      closeAllTabs: () => {
        if (anyTerminalOpen) {
          closeNativeChatSidePanelTerminals({
            owner,
            onAllClosed: () => appStoreActions.closeAllChatDockTabs(sessionKey, zone)
          })
          return
        }
        appStoreActions.closeAllChatDockTabs(sessionKey, zone)
      }
    }
  }, [ownerTabId, sessionKey, zone, zoneState])
}

export function DockZone({
  zone,
  zoneState,
  layout,
  sessionKey,
  worktreeId,
  paneKey,
  backgroundTaskInventory,
  availableKinds,
  coordination,
  containerRef,
  zoneVisible,
  expanded,
  showHideButton,
  minSize
}: {
  zone: DockZoneId
  zoneState: DockZoneState
  layout: ChatDockLayout
  sessionKey: string
  worktreeId: string | null
  paneKey?: string | null
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
  availableKinds: readonly NativeChatSidePanelKind[]
  coordination: DockZoneFileCoordination
  containerRef: React.RefObject<HTMLElement | null>
  zoneVisible: boolean
  expanded: boolean
  showHideButton: boolean
  minSize: string
}): React.JSX.Element {
  const t = useTranslate()
  const zoneRef = useRef<HTMLElement | null>(null)
  const tablistRef = useRef<HTMLDivElement | null>(null)
  const horizontal = zone === 'top' || zone === 'bottom'
  const activeTab = zoneState.tabs.find((tab) => tab.id === zoneState.activeTabId) ?? null
  const closeActions = useDockZoneCloseActions(sessionKey, zone, zoneState)
  const size = layout.sizes[zone]

  useEffect(() => {
    tablistRef.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [zoneState.activeTabId, zoneState.tabs])

  const expandLabel = expanded
    ? t('components.native-chat.sidePanel.restore', 'Restore side panel')
    : t('components.native-chat.sidePanel.expand', 'Expand side panel')
  const resizeFallback = t('components.native-chat.dockZones.resize', 'Resize {{zone}} and chat', {
    zone: dockZoneLabel(t, zone)
  })
  const newTabLabel = t('components.native-chat.sidePanel.newTab', 'New tab')
  const basis = size != null ? `${Math.round(size * 1000) / 10}%` : dockZoneDefaultBasis(zone)

  return (
    <aside
      ref={zoneRef}
      aria-label={dockZoneLabel(t, zone)}
      data-chat-dock-zone={zone}
      className={`relative flex min-h-0 min-w-0 flex-col overflow-clip bg-chat-canvas [overflow-clip-margin:4px] ${
        zone === 'side' || zone === 'right'
          ? 'border-l border-chat-composer-border'
          : zone === 'left'
            ? 'border-r border-chat-composer-border'
            : zone === 'bottom'
              ? 'border-t border-chat-composer-border'
              : 'border-b border-chat-composer-border'
      }`}
      style={{
        flex: expanded ? '1 1 100%' : `0 1 ${basis}`,
        minWidth: horizontal || expanded ? undefined : minSize,
        minHeight: !horizontal || expanded ? undefined : minSize
      }}
    >
      {expanded ? null : (
        <DockZoneResizer
          zone={zone}
          zoneRef={zoneRef}
          containerRef={containerRef}
          setSize={(ratio) => appStoreActions.setChatDockZoneSize(sessionKey, zone, ratio)}
          label={resizeFallback}
        />
      )}
      <div
        role="toolbar"
        aria-label={t('components.native-chat.dockZones.controls', 'Dock zone controls')}
        className="flex h-[var(--orca-pane-title-height)] shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-2.5"
      >
        <div className="flex min-w-0 items-center gap-1">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label={t('components.native-chat.dockZones.tabs', 'Dock zone tabs')}
            className="flex min-w-0 items-center gap-1 overflow-x-auto scrollbar-none"
            onKeyDown={(event) => {
              const target = event.target instanceof HTMLElement ? event.target : null
              if (!target || target.getAttribute('role') !== 'tab' || !activeTab) {
                return
              }
              const index = zoneState.tabs.findIndex((tab) => tab.id === activeTab.id)
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                const step = event.key === 'ArrowRight' ? 1 : -1
                const next =
                  zoneState.tabs[(index + step + zoneState.tabs.length) % zoneState.tabs.length]
                appStoreActions.setChatDockZoneActive(sessionKey, zone, next.id)
                const list = event.currentTarget
                requestAnimationFrame(() =>
                  list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
                )
              } else if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault()
                closeActions.closeTab(activeTab.id)
              }
            }}
          >
            {zoneState.tabs.map((tab, index) => (
              <DockZoneTabButton
                key={tab.id}
                tab={tab}
                zone={zone}
                index={index}
                count={zoneState.tabs.length}
                active={tab.id === activeTab?.id}
                layout={layout}
                sessionKey={sessionKey}
                file={coordination.fileForTab(tab)}
                onKeepFileOpen={coordination.keepFileOpen}
                closeActions={closeActions}
              />
            ))}
          </div>
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="chat-tool" size="icon-sm" aria-label={newTabLabel}>
                    <Plus className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={4}>
                {newTabLabel}
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" sideOffset={4} className="min-w-[240px]">
              {availableKinds.map((kind) => {
                const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
                return [
                  kind === 'side-chat' ? <DropdownMenuSeparator key={`${kind}-separator`} /> : null,
                  <DropdownMenuItem
                    key={kind}
                    onSelect={() => appStoreActions.openChatDockKind(sessionKey, kind, zone)}
                  >
                    <Icon className="size-3.5" />
                    {nativeChatSidePanelKindLabel(t, kind)}
                  </DropdownMenuItem>
                ]
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="chat-tool"
                size="icon-sm"
                aria-label={expandLabel}
                aria-pressed={expanded}
                onClick={() =>
                  appStoreActions.setChatDockExpandedZone(sessionKey, expanded ? null : zone)
                }
              >
                {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {expandLabel}
            </TooltipContent>
          </Tooltip>
          {showHideButton ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="chat-tool"
                  size="icon-sm"
                  aria-label={t('components.native-chat.sidePanel.hide', 'Hide side panel')}
                  onClick={() => appStoreActions.setChatDockVisible(sessionKey, false)}
                >
                  <PanelRight className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={4}>
                {t('components.native-chat.sidePanel.hide', 'Hide side panel')}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </div>
      {zoneState.tabs.map((tab) => (
        <DockZoneContent
          key={tab.id}
          tab={tab}
          active={tab.id === activeTab?.id}
          zoneVisible={zoneVisible}
          sessionKey={sessionKey}
          worktreeId={worktreeId}
          paneKey={paneKey}
          backgroundTaskInventory={backgroundTaskInventory}
          coordination={coordination}
        />
      ))}
    </aside>
  )
}
