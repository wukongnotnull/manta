import {
  Diff,
  FileText,
  Folder,
  Globe,
  ListChecks,
  MessageCircle,
  Smartphone,
  Terminal
} from 'lucide-react'
import type { useTranslate } from '@/i18n/use-translate'
import type { NativeChatSidePanelKind } from './native-chat-side-panel-state'

export const NATIVE_CHAT_SIDE_PANEL_KIND_ICONS = {
  changes: Diff,
  browser: Globe,
  emulator: Smartphone,
  files: Folder,
  markdown: FileText,
  terminal: Terminal,
  'side-chat': MessageCircle,
  'background-tasks': ListChecks
} as const

export function nativeChatSidePanelKindLabel(
  t: ReturnType<typeof useTranslate>,
  kind: NativeChatSidePanelKind
): string {
  switch (kind) {
    case 'changes':
      return t('components.native-chat.sidePanel.changes', 'Changes')
    case 'browser':
      return t('components.native-chat.sidePanel.browser', 'Browser')
    case 'emulator':
      return t('components.native-chat.sidePanel.emulator', 'Mobile emulator')
    case 'files':
      return t('components.native-chat.sidePanel.files', 'Files')
    case 'markdown':
      return t('components.native-chat.sidePanel.markdown', 'Markdown')
    case 'terminal':
      return t('components.native-chat.sidePanel.terminal', 'Terminal')
    case 'side-chat':
      return t('components.native-chat.sidePanel.sideChat', 'Side chat')
    case 'background-tasks':
      return t('components.native-chat.sidePanel.backgroundTasks', 'Background tasks')
  }
}
