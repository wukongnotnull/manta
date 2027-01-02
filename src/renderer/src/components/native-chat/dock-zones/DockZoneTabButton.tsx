import { X } from '@phosphor-icons/react'
import type { MouseEventHandler, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import {
  DOCK_ZONE_IDS,
  canMoveDockTabToZone,
  type ChatDockLayout,
  type ChatDockTab,
  type DockZoneId
} from './chat-dock-layout-state'
import type { DockZoneTabMeta } from './dock-zone-tab-layout'
import { reloadExtensionTab } from './extension-tab-actions'
import { openExtensionDetails } from '@/components/plugins/state/extension-detail-request'
import { useExtensionTabCatalog } from './extension-tab-catalog'

import { dockZoneLabel as zoneLabel } from './dock-zone-label'

export { zoneLabel as dockZoneLabel }

export type NativeChatSidePanelTabFile = {
  path: string | null
  relativePath: string | null
  kept: boolean
  label?: string
  dirty?: boolean
}

export type DockZoneTabCloseActions = {
  closeTab: (tabId: string) => void
  closeOtherTabs: (tabId: string) => void
  closeAllTabs: () => void
}

function ExtensionTabContextItems({ sessionKey, tabKey }: { sessionKey: string; tabKey: string }) {
  const t = useTranslate()
  const tab = useExtensionTabCatalog().get(tabKey)
  if (!tab) {
    return null
  }
  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuItem
        disabled={!tab.available}
        onSelect={() => reloadExtensionTab(sessionKey, tabKey)}
      >
        {t('extensionTabs.reload', 'Reload tab')}
      </ContextMenuItem>
      {tab.hasSettings ? (
        <ContextMenuItem
          onSelect={() => openExtensionDetails({ extensionKey: tab.extensionKey, settings: true })}
        >
          {t('extensionTabs.settings', 'Extension settings')}
        </ContextMenuItem>
      ) : null}
      <ContextMenuItem
        onSelect={() => openExtensionDetails({ extensionKey: tab.extensionKey, settings: false })}
      >
        {t('extensionTabs.details', 'View extension details')}
      </ContextMenuItem>
    </>
  )
}

export function DockZoneTabContextMenu({
  tab,
  zone,
  index,
  count,
  layout,
  sessionKey,
  file,
  label,
  preview,
  onKeepFileOpen,
  closeActions,
  children
}: {
  tab: ChatDockTab
  zone: DockZoneId
  index: number
  count: number
  layout: ChatDockLayout
  sessionKey: string
  file: NativeChatSidePanelTabFile | null
  label: string
  preview: boolean
  onKeepFileOpen: () => void
  closeActions: DockZoneTabCloseActions
  children: ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const several = count > 1
  const copy = (value: string) => () => {
    void window.api.ui.writeClipboardText(value).catch(() => {})
  }
  const movableZones = DOCK_ZONE_IDS.filter(
    (target) => target !== zone && canMoveDockTabToZone(layout, tab.id, target)
  )
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-[200px]">
        <ContextMenuItem onSelect={() => closeActions.closeTab(tab.id)}>
          {t('components.native-chat.sidePanel.closeTab', 'Close tab')}
        </ContextMenuItem>
        {preview ? (
          <ContextMenuItem onSelect={onKeepFileOpen}>
            {t('components.native-chat.sidePanel.keepOpen', 'Keep open')}
          </ContextMenuItem>
        ) : null}
        {several ? (
          <>
            <ContextMenuItem onSelect={() => closeActions.closeOtherTabs(tab.id)}>
              {t('components.native-chat.sidePanel.closeOtherTabs', 'Close other tabs')}
            </ContextMenuItem>
            <ContextMenuItem onSelect={closeActions.closeAllTabs}>
              {t('components.native-chat.sidePanel.closeAllTabs', 'Close all tabs')}
            </ContextMenuItem>
          </>
        ) : null}
        {file?.path ? (
          <>
            <ContextMenuSeparator />
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                {t('components.native-chat.sidePanel.copy', 'Copy')}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem onSelect={copy(file.path)}>
                  {t('components.native-chat.sidePanel.copyAbsolutePath', 'Absolute path')}
                </ContextMenuItem>
                <ContextMenuItem onSelect={copy(file.relativePath ?? file.path)}>
                  {t('components.native-chat.sidePanel.copyRelativePath', 'Relative path')}
                </ContextMenuItem>
                <ContextMenuItem onSelect={copy(label)}>
                  {t('components.native-chat.sidePanel.copyFilename', 'Filename')}
                </ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
          </>
        ) : null}
        <ContextMenuSeparator />
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            {t('components.native-chat.dockZones.moveTo', 'Move to')}
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            {movableZones.length === 0 ? (
              <ContextMenuItem disabled>
                {t('components.native-chat.dockZones.noMoveTarget', 'No available zone')}
              </ContextMenuItem>
            ) : (
              movableZones.map((target) => (
                <ContextMenuItem
                  key={target}
                  onSelect={() => appStoreActions.moveChatDockTab(sessionKey, tab.id, target)}
                >
                  {zoneLabel(t, target)}
                </ContextMenuItem>
              ))
            )}
          </ContextMenuSubContent>
        </ContextMenuSub>
        {several ? (
          <>
            <ContextMenuSeparator />
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                {t('components.native-chat.sidePanel.reorder', 'Reorder')}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem
                  disabled={index === 0}
                  onSelect={() => appStoreActions.reorderChatDockTab(sessionKey, zone, tab.id, -1)}
                >
                  {t('components.native-chat.sidePanel.moveLeft', 'Move left')}
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={index === count - 1}
                  onSelect={() => appStoreActions.reorderChatDockTab(sessionKey, zone, tab.id, 1)}
                >
                  {t('components.native-chat.sidePanel.moveRight', 'Move right')}
                </ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
          </>
        ) : null}
        {tab.kind === 'extension' ? (
          <ExtensionTabContextItems sessionKey={sessionKey} tabKey={tab.id} />
        ) : null}
      </ContextMenuContent>
    </ContextMenu>
  )
}

export function DockZoneTabCloseButton({
  active,
  name,
  onClick
}: {
  active: boolean
  name: string
  onClick: MouseEventHandler<HTMLButtonElement>
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <Button
      type="button"
      variant="chat-tool"
      size="icon-xxs"
      className={
        active ? undefined : 'invisible group-hover/dock-tab:visible [@media(hover:none)]:hidden'
      }
      aria-label={t('components.native-chat.sidePanel.closeNamedTab', 'Close tab {{name}}', {
        name
      })}
      onClick={onClick}
    >
      <X className="size-3" />
    </Button>
  )
}

export function DockZoneTabButton({
  tab,
  meta,
  zone,
  index,
  count,
  active,
  iconOnly = false,
  shrinkable = false,
  layout,
  sessionKey,
  file,
  onKeepFileOpen,
  closeActions
}: {
  tab: ChatDockTab
  zone: DockZoneId
  index: number
  count: number
  active: boolean
  meta: DockZoneTabMeta
  iconOnly?: boolean
  shrinkable?: boolean
  layout: ChatDockLayout
  sessionKey: string
  file: NativeChatSidePanelTabFile | null
  onKeepFileOpen: () => void
  closeActions: DockZoneTabCloseActions
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = meta.icon

  if (iconOnly) {
    return (
      <Tooltip>
        <DockZoneTabContextMenu
          tab={tab}
          zone={zone}
          index={index}
          count={count}
          layout={layout}
          sessionKey={sessionKey}
          file={file}
          label={meta.label}
          preview={meta.preview}
          onKeepFileOpen={onKeepFileOpen}
          closeActions={closeActions}
        >
          <TooltipTrigger asChild>
            {/* oxlint-disable-next-line manta/shared-controls -- compact icon-only tab inside role=tablist matching h-7 tab chrome. */}
            <button
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={meta.name}
              data-preview={meta.preview ? 'true' : undefined}
              data-icon-only="true"
              tabIndex={active ? 0 : -1}
              className="relative inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-chat-hint transition-colors hover:bg-chat-composer-border/25 hover:text-chat-foreground-strong focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              onClick={() => appStoreActions.setChatDockZoneActive(sessionKey, zone, tab.id)}
            >
              <Icon className="size-3.5 shrink-0" />
              {meta.dirty ? (
                <span
                  className="absolute top-1 right-1 size-1.5 rounded-full bg-primary"
                  aria-label={t(
                    'components.native-chat.sidePanel.unsavedChanges',
                    'Unsaved changes'
                  )}
                />
              ) : null}
            </button>
          </TooltipTrigger>
        </DockZoneTabContextMenu>
        <TooltipContent side="bottom" sideOffset={4}>
          {meta.name}
        </TooltipContent>
      </Tooltip>
    )
  }

  return (
    <DockZoneTabContextMenu
      tab={tab}
      zone={zone}
      index={index}
      count={count}
      layout={layout}
      sessionKey={sessionKey}
      file={file}
      label={meta.label}
      preview={meta.preview}
      onKeepFileOpen={onKeepFileOpen}
      closeActions={closeActions}
    >
      <span
        className={cn(
          'group/dock-tab inline-flex h-7 min-w-0 items-center gap-0.5 rounded-lg border pr-0.5 pl-2 text-sm transition-colors',
          shrinkable ? 'max-w-full shrink' : 'shrink-0',
          meta.preview && 'italic',
          active
            ? 'border-chat-composer-border bg-chat-composer-surface text-chat-foreground-strong'
            : 'border-transparent text-chat-hint hover:bg-chat-composer-border/25 hover:text-chat-foreground-strong'
        )}
      >
        {/* oxlint-disable-next-line manta/shared-controls -- the tab hit-area fills the composite tab strip chrome and carries role=tab semantics; it is not a shared button. */}
        <button
          type="button"
          role="tab"
          aria-selected={active}
          aria-label={meta.name}
          title={tab.kind === 'extension' ? meta.name : undefined}
          data-preview={meta.preview ? 'true' : undefined}
          tabIndex={active ? 0 : -1}
          className={cn(
            'inline-flex h-full min-w-0 items-center gap-1.5 px-0.5 whitespace-nowrap focus-visible:outline-none',
            // On touch screens the inactive tab owns the close button's space.
            !active && '[@media(hover:none)]:pr-6'
          )}
          onClick={() => appStoreActions.setChatDockZoneActive(sessionKey, zone, tab.id)}
        >
          <Icon className="size-3.5 shrink-0" />
          <span className="truncate">{meta.label}</span>
          {meta.dirty ? (
            <span
              className="size-1.5 shrink-0 rounded-full bg-primary"
              aria-label={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
            />
          ) : null}
        </button>
        <DockZoneTabCloseButton
          active={active}
          name={meta.name}
          onClick={() => closeActions.closeTab(tab.id)}
        />
      </span>
    </DockZoneTabContextMenu>
  )
}
