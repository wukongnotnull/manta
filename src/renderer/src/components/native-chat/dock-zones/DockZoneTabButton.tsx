import { X } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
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
import { resolveDockZoneTabMeta } from './dock-zone-tab-layout'

function zoneLabel(t: (key: string, fallback: string) => string, zone: DockZoneId): string {
  switch (zone) {
    case 'left':
      return t('components.native-chat.dockZones.zone.left', 'Left')
    case 'right':
      return t('components.native-chat.dockZones.zone.right', 'Right')
    case 'top':
      return t('components.native-chat.dockZones.zone.top', 'Top')
    case 'bottom':
      return t('components.native-chat.dockZones.zone.bottom', 'Bottom')
    case 'side':
      return t('components.native-chat.dockZones.zone.side', 'Side panel')
  }
}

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
      </ContextMenuContent>
    </ContextMenu>
  )
}

export function DockZoneTabButton({
  tab,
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
  iconOnly?: boolean
  shrinkable?: boolean
  layout: ChatDockLayout
  sessionKey: string
  file: NativeChatSidePanelTabFile | null
  onKeepFileOpen: () => void
  closeActions: DockZoneTabCloseActions
}): React.JSX.Element {
  const t = useTranslate()
  const meta = resolveDockZoneTabMeta(tab, file, t)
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
          'inline-flex h-7 min-w-0 items-center gap-0.5 rounded-lg border pr-0.5 pl-2 text-sm transition-colors',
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
          data-preview={meta.preview ? 'true' : undefined}
          tabIndex={active ? 0 : -1}
          className="inline-flex h-full min-w-0 items-center gap-1.5 px-0.5 whitespace-nowrap focus-visible:outline-none"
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
        {/* oxlint-disable-next-line manta/shared-controls -- a size-5 close control embedded inside tab chrome is below every shared icon size. */}
        <button
          type="button"
          aria-label={t('components.native-chat.sidePanel.closeNamedTab', 'Close tab {{name}}', {
            name: meta.name
          })}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-chat-hint hover:bg-chat-composer-border/30 hover:text-chat-foreground-strong"
          onClick={() => closeActions.closeTab(tab.id)}
        >
          <X className="size-3" />
        </button>
      </span>
    </DockZoneTabContextMenu>
  )
}
