import { CaretDown, Check, X } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import type { ChatDockLayout, ChatDockTab, DockZoneId } from './chat-dock-layout-state'
import type { DockZoneFileCoordination } from './DockZoneContent'
import { DockZoneTabContextMenu, type DockZoneTabCloseActions } from './DockZoneTabButton'
import type { DockZoneTabMeta } from './dock-zone-tab-layout'

export function DockZoneTabCapsule({
  tabs,
  items,
  activeTab,
  zone,
  layout,
  sessionKey,
  coordination,
  closeActions
}: {
  tabs: readonly ChatDockTab[]
  items: readonly { meta: DockZoneTabMeta }[]
  activeTab: ChatDockTab
  zone: DockZoneId
  layout: ChatDockLayout
  sessionKey: string
  coordination: DockZoneFileCoordination
  closeActions: DockZoneTabCloseActions
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (tabs.length <= 1 && open) {
      setOpen(false)
    }
  }, [open, tabs.length])

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab.id)
  )
  const activeFile = coordination.fileForTab(activeTab)
  const activeMeta = items[activeIndex].meta
  const ActiveIcon = activeMeta.icon
  const anyOtherDirty = items.some(({ meta }, index) => index !== activeIndex && meta.dirty)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <DockZoneTabContextMenu
        tab={activeTab}
        zone={zone}
        index={activeIndex}
        count={tabs.length}
        layout={layout}
        sessionKey={sessionKey}
        file={activeFile}
        label={activeMeta.label}
        preview={activeMeta.preview}
        onKeepFileOpen={coordination.keepFileOpen}
        closeActions={closeActions}
      >
        <PopoverTrigger asChild>
          {/* oxlint-disable-next-line manta/shared-controls -- composite tab-strip capsule matching DockZoneTabButton chrome. */}
          <button
            type="button"
            data-chat-dock-tab-capsule="true"
            title={activeTab.kind === 'extension' ? activeMeta.name : undefined}
            aria-label={t(
              'components.native-chat.dockZones.switchTab',
              '{{name}} — Switch tab ({{count}} open)',
              { name: activeMeta.name, count: tabs.length }
            )}
            className={cn(
              'inline-flex h-7 min-w-0 max-w-full items-center gap-1.5 rounded-lg border border-chat-composer-border bg-chat-composer-surface pr-1.5 pl-2 text-sm text-chat-foreground-strong transition-colors hover:bg-chat-composer-border/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              activeMeta.preview && 'italic'
            )}
            onKeyDown={(event) => {
              if (open) {
                return
              }
              if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault()
                closeActions.closeTab(activeTab.id)
                return
              }
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                const step = event.key === 'ArrowRight' ? 1 : -1
                const next = tabs[(activeIndex + step + tabs.length) % tabs.length]
                appStoreActions.setChatDockZoneActive(sessionKey, zone, next.id)
              }
            }}
          >
            <ActiveIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">{activeMeta.label}</span>
            {activeMeta.dirty ? (
              <span
                className="size-1.5 shrink-0 rounded-full bg-primary"
                aria-label={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
              />
            ) : null}
            <span className="relative inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-chat-composer-border/45 px-1 text-2xs font-medium tabular-nums text-chat-hint">
              {tabs.length}
              {!activeMeta.dirty && anyOtherDirty ? (
                <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary" />
              ) : null}
            </span>
            <CaretDown className="size-3 shrink-0 text-chat-hint" />
          </button>
        </PopoverTrigger>
      </DockZoneTabContextMenu>

      <PopoverContent
        align="start"
        sideOffset={4}
        tone="menu"
        scrollable
        className="w-[236px] max-w-[calc(100vw-24px)]"
      >
        <div className="px-2 py-1 text-2xs font-medium text-chat-hint">
          {t('components.native-chat.dockZones.openTabsCount', 'Open tabs ({{count}})', {
            count: tabs.length
          })}
        </div>
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={t('components.native-chat.dockZones.tabs', 'Dock zone tabs')}
          className="flex flex-col gap-0.5"
          onKeyDown={(event) => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
              return
            }
            const items = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')
            )
            const current =
              document.activeElement instanceof HTMLElement
                ? items.indexOf(document.activeElement)
                : -1
            if (items.length === 0) {
              return
            }
            event.preventDefault()
            const step = event.key === 'ArrowDown' ? 1 : -1
            const nextIndex = current === -1 ? 0 : (current + step + items.length) % items.length
            items[nextIndex]?.focus()
          }}
        >
          {tabs.map((tab, index) => {
            const file = coordination.fileForTab(tab)
            const meta = items[index].meta
            const Icon = meta.icon
            const isActive = tab.id === activeTab.id
            return (
              <DockZoneTabContextMenu
                key={tab.id}
                tab={tab}
                zone={zone}
                index={index}
                count={tabs.length}
                layout={layout}
                sessionKey={sessionKey}
                file={file}
                label={meta.label}
                preview={meta.preview}
                onKeepFileOpen={coordination.keepFileOpen}
                closeActions={closeActions}
              >
                <div
                  className={cn(
                    'group flex h-7 items-center gap-1 rounded-md pr-1 pl-2 text-sm transition-colors',
                    isActive
                      ? 'bg-chat-composer-border/35 text-chat-foreground-strong'
                      : 'text-chat-foreground hover:bg-chat-composer-border/20 hover:text-chat-foreground-strong'
                  )}
                >
                  {/* oxlint-disable-next-line manta/shared-controls -- composite popover tab row carrying role=tab semantics beside a sibling close button. */}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={meta.name}
                    title={tab.kind === 'extension' ? meta.name : undefined}
                    data-preview={meta.preview ? 'true' : undefined}
                    className={cn(
                      'flex h-full min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none',
                      meta.preview && 'italic',
                      isActive && 'font-medium'
                    )}
                    onClick={() => {
                      appStoreActions.setChatDockZoneActive(sessionKey, zone, tab.id)
                      setOpen(false)
                    }}
                  >
                    <Icon
                      className={cn(
                        'size-3.5 shrink-0',
                        isActive ? 'text-chat-foreground-strong' : 'text-chat-hint'
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate">{meta.label}</span>
                    {meta.dirty ? (
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-primary"
                        aria-label={t(
                          'components.native-chat.sidePanel.unsavedChanges',
                          'Unsaved changes'
                        )}
                      />
                    ) : null}
                    {isActive ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
                  </button>
                  {/* oxlint-disable-next-line manta/shared-controls -- compact size-5 close control embedded inside tab list row. */}
                  <button
                    type="button"
                    aria-label={t(
                      'components.native-chat.sidePanel.closeNamedTab',
                      'Close tab {{name}}',
                      { name: meta.name }
                    )}
                    className={cn(
                      'inline-flex size-5 shrink-0 items-center justify-center rounded-md text-chat-hint transition-opacity hover:bg-chat-composer-border/35 hover:text-chat-foreground-strong focus-visible:opacity-100 focus-visible:outline-none',
                      isActive ? 'opacity-80' : 'opacity-0 group-hover:opacity-100'
                    )}
                    onClick={(event) => {
                      event.stopPropagation()
                      closeActions.closeTab(tab.id)
                    }}
                  >
                    <X className="size-3" />
                  </button>
                </div>
              </DockZoneTabContextMenu>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
