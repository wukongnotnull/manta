import {
  Chats,
  GitDiff as Diff,
  FileText,
  Folder,
  Globe,
  House,
  ListChecks,
  ChatCircle as MessageCircle,
  Plug,
  DeviceMobile as Smartphone,
  Terminal,
  Users
} from '@phosphor-icons/react'
import type { useTranslate } from '@/i18n/use-translate'
import {
  BOT_CHAT_SIDE_PANEL_KINDS,
  NATIVE_CHAT_SIDE_PANEL_KINDS,
  type BotChatSidePanelKind,
  type NativeChatSidePanelKind
} from '../../../../../shared/native-chat/chat-dock-layout'

export type { BotChatSidePanelKind, NativeChatSidePanelKind }
export { BOT_CHAT_SIDE_PANEL_KINDS }

/** Default tabs opened when summoning a bot conversation's empty side panel. */
export const BOT_CHAT_DEFAULT_SIDE_PANEL_KINDS: readonly NativeChatSidePanelKind[] = [
  ...BOT_CHAT_SIDE_PANEL_KINDS,
  'files'
]

/** Default tabs opened when summoning a bot group room's empty side panel. */
export const BOT_GROUP_DEFAULT_SIDE_PANEL_KINDS: readonly NativeChatSidePanelKind[] = [
  'bot-home',
  'files'
]

export function isBotSidePanelKind(kind: NativeChatSidePanelKind): kind is BotChatSidePanelKind {
  return (
    kind === 'bot-home' ||
    kind === 'bot-connectors' ||
    kind === 'bot-chats' ||
    kind === 'bot-people'
  )
}

/** True for items grouped in the bot's top side-panel menu section (Home, Connectors, Chats, People, Files). */
export function isBotSidePanelPrimaryKind(
  kind: NativeChatSidePanelKind,
  hasBotTabs: boolean
): boolean {
  return isBotSidePanelKind(kind) || (hasBotTabs && kind === 'files')
}

/** The general session tools shown in every chat, in launcher order. */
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
  'bot-home': House,
  'bot-connectors': Plug,
  'bot-chats': Chats,
  'bot-people': Users,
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
    case 'bot-home':
      return t('bots.items.tab', 'Home')
    case 'bot-connectors':
      return t('bots.connectors.tab', 'Connectors')
    case 'bot-chats':
      return t('bots.chats.title', 'Chats')
    case 'bot-people':
      return t('bots.people.tab', 'People')
    case 'changes':
      return t('components.native-chat.sidePanel.changes', 'Changes')
    case 'browser':
      return t('components.native-chat.sidePanel.browser', 'Browser')
    case 'emulator':
      return t('components.native-chat.sidePanel.emulator', 'Mobile emulator')
    case 'files':
      return t('components.native-chat.sidePanel.files', 'File Explorer')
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
