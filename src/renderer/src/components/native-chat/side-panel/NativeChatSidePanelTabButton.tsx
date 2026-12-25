import type { SetStateAction } from 'react'
import { File, X } from 'lucide-react'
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
import { basename } from '@/lib/path'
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

export type NativeChatSidePanelTabFile = {
  path: string | null
  relativePath: string | null
  kept: boolean
  label?: string
  dirty?: boolean
}

export function NativeChatSidePanelTabButton({
  tab,
  index,
  count,
  active,
  setState,
  file,
  onKeepFileOpen,
  closeActions
}: {
  tab: NativeChatSidePanelTab
  index: number
  count: number
  active: boolean
  setState: (action: SetStateAction<NativeChatSidePanelState>) => void
  /** The file a Files or Markdown tab shows; an unkept Files one is a preview the next pick replaces. */
  file: NativeChatSidePanelTabFile | null
  onKeepFileOpen: () => void
  closeActions?: {
    closeTab: (tabId: string) => void
    closeOtherTabs: (tabId: string) => void
    closeAllTabs: () => void
  }
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = tab.kind === 'files' && file ? File : NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[tab.kind]
  const label = file
    ? (file.label ?? (file.path ? basename(file.path) : nativeChatSidePanelKindLabel(t, tab.kind)))
    : nativeChatSidePanelKindLabel(t, tab.kind)
  const preview = tab.kind === 'files' && file !== null && !file.kept
  const dirty = file?.dirty === true
  const name = preview
    ? t('components.native-chat.sidePanel.previewTabName', '{{name}}, preview', { name: label })
    : label
  const several = count > 1
  const copy = (value: string) => () => {
    void window.api.ui.writeClipboardText(value).catch(() => {})
  }
  const closeTab =
    closeActions?.closeTab ??
    ((tabId: string) => setState((current) => closeNativeChatSidePanelTab(current, tabId)))
  const closeOtherTabs =
    closeActions?.closeOtherTabs ??
    ((tabId: string) => setState((current) => closeOtherNativeChatSidePanelTabs(current, tabId)))
  const closeAllTabs =
    closeActions?.closeAllTabs ??
    (() => setState((current) => closeAllNativeChatSidePanelTabs(current)))
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <span
          className={cn(
            'inline-flex h-7 min-w-0 shrink-0 items-center gap-0.5 rounded-lg border pr-0.5 pl-2 text-sm transition-colors',
            preview && 'italic',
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
            aria-label={name}
            data-preview={preview ? 'true' : undefined}
            tabIndex={active ? 0 : -1}
            className="inline-flex h-full min-w-0 items-center gap-1.5 px-0.5 whitespace-nowrap focus-visible:outline-none"
            onClick={() => setState((current) => selectNativeChatSidePanelTab(current, tab.id))}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="truncate">{label}</span>
            {dirty ? (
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
              name
            })}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-chat-hint hover:bg-chat-composer-border/30 hover:text-chat-foreground-strong"
            onClick={() => closeTab(tab.id)}
          >
            <X className="size-3" />
          </button>
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-[200px]">
        <ContextMenuItem onSelect={() => closeTab(tab.id)}>
          {t('components.native-chat.sidePanel.closeTab', 'Close tab')}
        </ContextMenuItem>
        {preview ? (
          <ContextMenuItem onSelect={onKeepFileOpen}>
            {t('components.native-chat.sidePanel.keepOpen', 'Keep open')}
          </ContextMenuItem>
        ) : null}
        {several ? (
          <>
            <ContextMenuItem onSelect={() => closeOtherTabs(tab.id)}>
              {t('components.native-chat.sidePanel.closeOtherTabs', 'Close other tabs')}
            </ContextMenuItem>
            <ContextMenuItem onSelect={closeAllTabs}>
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
