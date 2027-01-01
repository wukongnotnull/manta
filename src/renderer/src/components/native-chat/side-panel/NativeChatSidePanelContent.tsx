import { SidePanelEmptyState } from './SidePanelEmptyState'
import { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel,
  type NativeChatSidePanelKind
} from './native-chat-side-panel-kinds'

export function NativeChatSidePanelContent({
  kind
}: {
  kind: NativeChatSidePanelKind
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
  return (
    <SidePanelEmptyState
      icon={Icon}
      title={nativeChatSidePanelKindLabel(t, kind)}
      body={t(
        'components.native-chat.sidePanel.contentPending',
        'This session tool opens here as the panel integrations land.'
      )}
    />
  )
}
