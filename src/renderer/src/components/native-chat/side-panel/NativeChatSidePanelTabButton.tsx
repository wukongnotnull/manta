import type { SetStateAction } from 'react'
import { X } from 'lucide-react'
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
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  closeAllNativeChatSidePanelTabs,
  closeNativeChatSidePanelTab,
  closeOtherNativeChatSidePanelTabs,
  moveNativeChatSidePanelTab,
  selectNativeChatSidePanelTab,
  type NativeChatSidePanelState,
  type NativeChatSidePanelTab
} from './native-chat-side-panel-state'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel
} from './native-chat-side-panel-kinds'

export function NativeChatSidePanelTabButton({
  tab,
  index,
  count,
  active,
  setState
}: {
  tab: NativeChatSidePanelTab
  index: number
  count: number
  active: boolean
  setState: (action: SetStateAction<NativeChatSidePanelState>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[tab.kind]
  const label = nativeChatSidePanelKindLabel(t, tab.kind)
  const several = count > 1
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <span
          className={cn(
            'inline-flex h-7 min-w-0 shrink-0 items-center gap-0.5 rounded-lg border pr-0.5 pl-2 text-sm transition-colors',
            active
              ? 'border-chat-composer-border bg-chat-composer-surface text-chat-foreground-strong'
              : 'border-transparent text-chat-hint hover:bg-chat-composer-border/25 hover:text-chat-foreground-strong'
          )}
        >
          <button
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className="inline-flex h-full min-w-0 items-center gap-1.5 px-0.5 whitespace-nowrap focus-visible:outline-none"
            onClick={() => setState((current) => selectNativeChatSidePanelTab(current, tab.id))}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
          <button
            type="button"
            aria-label={t('components.native-chat.sidePanel.closeNamedTab', 'Close tab {{name}}', {
              name: label
            })}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-chat-hint hover:bg-chat-composer-border/30 hover:text-chat-foreground-strong"
            onClick={() => setState((current) => closeNativeChatSidePanelTab(current, tab.id))}
          >
            <X className="size-3" />
          </button>
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-[200px]">
        <ContextMenuItem
          onSelect={() => setState((current) => closeNativeChatSidePanelTab(current, tab.id))}
        >
          {t('components.native-chat.sidePanel.closeTab', 'Close tab')}
        </ContextMenuItem>
        {several ? (
          <>
            <ContextMenuItem
              onSelect={() =>
                setState((current) => closeOtherNativeChatSidePanelTabs(current, tab.id))
              }
            >
              {t('components.native-chat.sidePanel.closeOtherTabs', 'Close other tabs')}
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={() => setState((current) => closeAllNativeChatSidePanelTabs(current))}
            >
              {t('components.native-chat.sidePanel.closeAllTabs', 'Close all tabs')}
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuSub>
              <ContextMenuSubTrigger>
                {t('components.native-chat.sidePanel.reorder', 'Reorder')}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem
                  disabled={index === 0}
                  onSelect={() =>
                    setState((current) => moveNativeChatSidePanelTab(current, tab.id, -1))
                  }
                >
                  {t('components.native-chat.sidePanel.moveLeft', 'Move left')}
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={index === count - 1}
                  onSelect={() =>
                    setState((current) => moveNativeChatSidePanelTab(current, tab.id, 1))
                  }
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
