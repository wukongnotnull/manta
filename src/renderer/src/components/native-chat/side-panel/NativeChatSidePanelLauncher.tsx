import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel
} from './native-chat-side-panel-kinds'
import { NativeChatSidePanelDiffCount } from './changes/NativeChatSidePanelChangeRow'
import { mergeUncommittedChanges, sumChanges } from './changes/native-chat-side-panel-changes'
import type { NativeChatSidePanelKind } from './native-chat-side-panel-state'

export function SidePanelLauncher({
  worktreeId,
  availableKinds,
  onOpenKind
}: {
  worktreeId: string | null
  availableKinds: readonly NativeChatSidePanelKind[]
  onOpenKind: (kind: NativeChatSidePanelKind) => void
}): React.JSX.Element {
  const t = useTranslate()
  const status = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const totals = status?.length ? sumChanges(mergeUncommittedChanges(status)) : null
  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto">
      <div
        role="group"
        aria-label={t('components.native-chat.sidePanel.launcher', 'Open in side panel')}
        className="m-auto flex w-full max-w-[280px] flex-col gap-1 p-3"
      >
        {availableKinds.map((kind) => {
          const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
          return (
            // oxlint-disable-next-line manta/shared-controls -- launcher rows are full-width menu-style list rows with a trailing diff counter, not shared button treatments.
            <button
              key={kind}
              type="button"
              className="flex h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-chat-foreground-strong transition-colors hover:bg-chat-composer-border/30 focus-visible:bg-chat-composer-border/30 focus-visible:outline-none"
              onClick={() => onOpenKind(kind)}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate text-sm">{nativeChatSidePanelKindLabel(t, kind)}</span>
              {kind === 'changes' && totals ? (
                <NativeChatSidePanelDiffCount added={totals.added} removed={totals.removed} />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
