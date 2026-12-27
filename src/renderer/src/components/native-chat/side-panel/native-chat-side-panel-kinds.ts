import {
  GitDiff as Diff,
  FileText,
  Folder,
  Globe,
  ListChecks,
  ChatCircle as MessageCircle,
  DeviceMobile as Smartphone,
  Terminal
} from '@phosphor-icons/react'
import type { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_SIDE_PANEL_KINDS,
  type NativeChatSidePanelKind
} from '../../../../../shared/native-chat/chat-dock-layout'

export type { NativeChatSidePanelKind }

/** The tools that work today, in launcher order; the rest stay out of menus until they land. */
export const NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS: readonly NativeChatSidePanelKind[] =
  NATIVE_CHAT_SIDE_PANEL_KINDS.filter(
    (kind) =>
      kind === 'changes' ||
      kind === 'browser' ||
      kind === 'emulator' ||
      kind === 'files' ||
      kind === 'markdown' ||
      kind === 'terminal' ||
      kind === 'side-chat' ||
      kind === 'background-tasks'
  )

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
