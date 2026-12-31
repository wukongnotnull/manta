import { ExtensionTabLauncher } from '../dock-zones/ExtensionTabPicker'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import {
  isBotSidePanelKind,
  isBotSidePanelPrimaryKind,
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel,
  type NativeChatSidePanelKind
} from './native-chat-side-panel-kinds'
import { NativeChatSidePanelDiffCount } from './changes/NativeChatSidePanelChangeRow'
import { mergeUncommittedChanges, sumChanges } from './changes/native-chat-side-panel-changes'

export function SidePanelLauncher({
  sessionKey,
  worktreeId,
  availableKinds,
  onOpenKind
}: {
  sessionKey: string
  worktreeId: string | null
  availableKinds: readonly NativeChatSidePanelKind[]
  onOpenKind: (kind: NativeChatSidePanelKind) => void
}): React.JSX.Element {
  const t = useTranslate()
  const changesShortcut = useOptionalShortcutLabel('sidebar.sourceControl.toggle')
  const filesShortcut = useOptionalShortcutLabel('sidebar.explorer.toggle')
  const sideChatShortcut = useOptionalShortcutLabel('chat.sideChat.toggle')
  const sideTerminalShortcut = useOptionalShortcutLabel('chat.sideTerminal.toggle')
  const shortcutByKind: Partial<Record<NativeChatSidePanelKind, string>> = {}
  if (changesShortcut) {
    shortcutByKind.changes = changesShortcut
  }
  if (filesShortcut) {
    shortcutByKind.files = filesShortcut
  }
  if (sideChatShortcut) {
    shortcutByKind['side-chat'] = sideChatShortcut
  }
  if (sideTerminalShortcut) {
    shortcutByKind.terminal = sideTerminalShortcut
  }
  const status = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const totals = status?.length ? sumChanges(mergeUncommittedChanges(status)) : null
  const hasBotTabs = availableKinds.some(isBotSidePanelKind)
  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto">
      <div
        role="group"
        aria-label={t('components.native-chat.sidePanel.launcher', 'Open in side panel')}
        className="m-auto flex w-full max-w-[280px] flex-col gap-1 p-3"
      >
        {availableKinds.map((kind, index) => {
          const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
          const prev = index > 0 ? availableKinds[index - 1] : null
          const needsDivider =
            prev !== null &&
            isBotSidePanelPrimaryKind(prev, hasBotTabs) &&
            !isBotSidePanelPrimaryKind(kind, hasBotTabs)
          return (
            <div key={kind} className="contents">
              {needsDivider ? <div className="my-1 h-px bg-chat-composer-border" /> : null}
              {/* oxlint-disable-next-line manta/shared-controls -- launcher rows are full-width menu-style list rows with a trailing diff counter, not shared button treatments. */}
              <button
                type="button"
                className="flex h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-chat-foreground-strong transition-colors hover:bg-chat-composer-border/30 focus-visible:bg-chat-composer-border/30 focus-visible:outline-none"
                onClick={() => onOpenKind(kind)}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate text-sm">{nativeChatSidePanelKindLabel(t, kind)}</span>
                <span className="ml-auto flex shrink-0 items-center gap-2">
                  {kind === 'changes' && totals ? (
                    <NativeChatSidePanelDiffCount added={totals.added} removed={totals.removed} />
                  ) : null}
                  {shortcutByKind[kind] ? (
                    <kbd className="text-xs text-chat-hint">{shortcutByKind[kind]}</kbd>
                  ) : null}
                </span>
              </button>
            </div>
          )
        })}
        <ExtensionTabLauncher sessionKey={sessionKey} />
      </div>
    </div>
  )
}
