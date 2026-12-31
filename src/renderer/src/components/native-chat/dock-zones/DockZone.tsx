import { confirmCloseExtensionTabs, useDirtyExtensionTabKeys } from './extension-tab-actions'
import { useExtensionTabCatalog } from './extension-tab-catalog'
import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import type { NativeChatSidePanelKind } from '../side-panel/native-chat-side-panel-kinds'
import { closeNativeChatSidePanelTerminals } from '../side-panel/terminal/native-chat-side-panel-terminal'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import type { ChatDockLayout, DockZoneState, DockZoneId } from './chat-dock-layout-state'
import { DockZoneNewTabMenu, DockZoneWindowButtons } from './DockZoneHeaderControls'
import { DockZoneContent, type DockZoneFileCoordination } from './DockZoneContent'
import { DockZoneResizer } from './DockZoneResizer'
import { DockZoneTabButton, dockZoneLabel } from './DockZoneTabButton'
import { DockZoneTabCapsule } from './DockZoneTabCapsule'
import {
  DOCK_ZONE_TAB_GAP,
  resolveDockZoneTabDisplayMode,
  resolveDockZoneTabMeta,
  type DockZoneTabDisplayMode
} from './dock-zone-tab-layout'
import { dockZoneBasis } from './dock-zone-sizing'
import { CollapsedSidebarHeaderSpacer } from '@/app-shell/chrome/CollapsedSidebarHeaderSpacer'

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
    const confirmBulkClose = (keep?: string): Promise<boolean> =>
      confirmCloseExtensionTabs(
        sessionKey,
        zoneState?.tabs
          .filter((tab) => tab.kind === 'extension' && tab.id !== keep)
          .map((tab) => tab.id) ?? []
      )
    const isTerminal = (tabId: string): boolean =>
      zoneState?.tabs.find((tab) => tab.id === tabId)?.kind === 'terminal'
    const otherTerminalOpen = (tabId: string): boolean =>
      zoneState?.tabs.some((tab) => tab.kind === 'terminal' && tab.id !== tabId) === true
    const anyTerminalOpen = zoneState?.tabs.some((tab) => tab.kind === 'terminal') === true
    return {
      closeTab: async (tabId) => {
        if (
          zoneState?.tabs.some((tab) => tab.id === tabId && tab.kind === 'extension') &&
          !(await confirmCloseExtensionTabs(sessionKey, [tabId]))
        ) {
          return
        }
        if (isTerminal(tabId)) {
          closeNativeChatSidePanelTerminals({
            owner,
            onAllClosed: () => appStoreActions.closeChatDockTab(sessionKey, tabId)
          })
          return
        }
        appStoreActions.closeChatDockTab(sessionKey, tabId)
      },
      closeOtherTabs: async (tabId) => {
        if (!(await confirmBulkClose(tabId))) {
          return
        }
        if (otherTerminalOpen(tabId)) {
          closeNativeChatSidePanelTerminals({
            owner,
            onAllClosed: () => appStoreActions.closeOtherChatDockTabs(sessionKey, tabId)
          })
          return
        }
        appStoreActions.closeOtherChatDockTabs(sessionKey, tabId)
      },
      closeAllTabs: async () => {
        if (!(await confirmBulkClose())) {
          return
        }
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
  minSize,
  reserveLeadingSpace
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
  /** This zone's toolbar starts under the collapsed sidebar's floating controls. */
  reserveLeadingSpace: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const zoneRef = useRef<HTMLElement | null>(null)
  const tabsAreaRef = useRef<HTMLDivElement | null>(null)
  const measureRowRef = useRef<HTMLDivElement | null>(null)
  const newTabTriggerRef = useRef<HTMLSpanElement | null>(null)
  const [displayMode, setDisplayMode] = useState<DockZoneTabDisplayMode>('full')
  const horizontal = zone === 'top' || zone === 'bottom'
  const activeTab = zoneState.tabs.find((tab) => tab.id === zoneState.activeTabId) ?? null
  const closeActions = useDockZoneCloseActions(sessionKey, zone, zoneState)
  const size = layout.sizes[zone]

  const catalog = useExtensionTabCatalog()
  const dirty = useDirtyExtensionTabKeys(sessionKey)
  const tabItems = zoneState.tabs.map((tab) => {
    const file = coordination.fileForTab(tab)
    return {
      tab,
      file,
      meta: resolveDockZoneTabMeta(tab, file, t, catalog.get(tab.id), dirty.has(tab.id))
    }
  })
  const iconKeys = tabItems.map(({ meta }) => meta.iconKey)
  const iconKeysSignature = iconKeys.join('\u001f')
  const tabsSignature = tabItems
    .map(({ tab, meta }) => `${tab.id}:${meta.iconKey}:${meta.label}:${meta.preview}:${meta.dirty}`)
    .join('|')

  useLayoutEffect(() => {
    const area = tabsAreaRef.current
    const measureRow = measureRowRef.current
    if (!area || !measureRow) {
      return
    }
    const recompute = (): void => {
      const areaWidth = area.clientWidth
      if (areaWidth <= 0) {
        return
      }
      const newTabWidth = newTabTriggerRef.current?.offsetWidth ?? 28
      const availableWidth = Math.max(0, areaWidth - newTabWidth - DOCK_ZONE_TAB_GAP)
      const tabWidths = Array.from(measureRow.children, (child) =>
        Math.ceil(child.getBoundingClientRect().width)
      )
      const measuredIconKeys = iconKeysSignature === '' ? [] : iconKeysSignature.split('\u001f')
      const next = resolveDockZoneTabDisplayMode({
        tabWidths,
        iconKeys: measuredIconKeys,
        availableWidth
      })
      setDisplayMode((prev) => (prev === next ? prev : next))
    }

    recompute()
    if (typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(recompute)
    observer.observe(area)
    return () => observer.disconnect()
  }, [tabsSignature, iconKeysSignature, zoneVisible, reserveLeadingSpace])

  const resizeFallback = t('components.native-chat.dockZones.resize', 'Resize {{zone}} and chat', {
    zone: dockZoneLabel(t, zone)
  })
  const basis = dockZoneBasis(zone, size)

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
        className="flex h-(--app-header-height) shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-2.5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {reserveLeadingSpace ? <CollapsedSidebarHeaderSpacer className="-ml-2.5" /> : null}
          <div
            ref={tabsAreaRef}
            data-tab-display-mode={displayMode}
            className="relative flex min-w-0 flex-1 items-center gap-1"
          >
            {/* Hidden full-width mirror so mode switches never oscillate against rendered widths. */}
            <div
              ref={measureRowRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute top-0 left-0 flex h-0 items-center gap-1 overflow-hidden whitespace-nowrap"
            >
              {tabItems.map(({ tab, meta }) => {
                const Icon = meta.icon
                return (
                  <span
                    key={tab.id}
                    className={cn(
                      'inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg border pr-0.5 pl-2 text-sm',
                      meta.preview && 'italic'
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 px-0.5 whitespace-nowrap">
                      <Icon className="size-3.5 shrink-0" />
                      <span>{meta.label}</span>
                      {meta.dirty ? <span className="size-1.5 shrink-0" /> : null}
                    </span>
                    <span className="inline-flex size-5 shrink-0" />
                  </span>
                )
              })}
            </div>

            {displayMode === 'capsule' && activeTab ? (
              <DockZoneTabCapsule
                tabs={zoneState.tabs}
                items={tabItems}
                activeTab={activeTab}
                zone={zone}
                layout={layout}
                sessionKey={sessionKey}
                coordination={coordination}
                closeActions={closeActions}
              />
            ) : (
              <div
                role="tablist"
                aria-label={t('components.native-chat.dockZones.tabs', 'Dock zone tabs')}
                className="flex min-w-0 items-center gap-1 overflow-hidden"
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
                {tabItems.map(({ tab, file, meta }, index) => {
                  const isActive = tab.id === activeTab?.id
                  return (
                    <DockZoneTabButton
                      key={tab.id}
                      tab={tab}
                      zone={zone}
                      index={index}
                      count={zoneState.tabs.length}
                      active={isActive}
                      iconOnly={displayMode === 'icons' && !isActive}
                      shrinkable={displayMode === 'icons' || zoneState.tabs.length === 1}
                      layout={layout}
                      sessionKey={sessionKey}
                      file={file}
                      meta={meta}
                      onKeepFileOpen={coordination.keepFileOpen}
                      closeActions={closeActions}
                    />
                  )
                })}
              </div>
            )}

            <span ref={newTabTriggerRef} className="inline-flex shrink-0">
              <DockZoneNewTabMenu
                sessionKey={sessionKey}
                zone={zone}
                availableKinds={availableKinds}
                onOpenKind={(kind) => appStoreActions.openChatDockKind(sessionKey, kind, zone)}
              />
            </span>
          </div>
        </div>
        <DockZoneWindowButtons
          expanded={expanded}
          onToggleExpanded={() =>
            appStoreActions.setChatDockExpandedZone(sessionKey, expanded ? null : zone)
          }
          onHide={
            showHideButton ? () => appStoreActions.setChatDockVisible(sessionKey, false) : undefined
          }
        />
      </div>
      {zoneState.tabs.map((tab) => (
        <DockZoneContent
          key={tab.id}
          tab={tab}
          zone={zone}
          expanded={expanded}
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
