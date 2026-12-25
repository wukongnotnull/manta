import { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel
} from './native-chat-side-panel-kinds'
import type { NativeChatSidePanelKind } from './native-chat-side-panel-state'

export function NativeChatSidePanelContent({
  kind
}: {
  kind: NativeChatSidePanelKind
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <Icon className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">
        {nativeChatSidePanelKindLabel(t, kind)}
      </div>
      <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
        {t(
          'components.native-chat.sidePanel.contentPending',
          'This session tool opens here as the panel integrations land.'
        )}
      </p>
    </div>
  )
}
