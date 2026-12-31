import {
  getAppearancePaneSearchEntries,
  getWindowSearchEntries,
  getTypographyEntries,
  getZoomEntries
} from '@/components/settings/appearance/appearance-search'
import { getWorktreeCardStyleEntry } from '@/components/settings/appearance/appearance-worktree-card-style-search'
import { getChatAppearanceSearchEntries } from '@/components/settings/appearance/chat/chat-appearance-search'
import { getChatBehaviorSearchEntries } from '@/components/settings/chat/chat-behavior-search'
import { getChatTurnActivitySearchEntries } from '@/components/settings/chat/chat-turn-activity-search'
import { getChatNamingSearchEntry } from '@/components/settings/chat/chat-naming-search'
import { getChatInlineVisualsSearchEntry } from '@/components/settings/chat/chat-inline-visuals-search'
import { getChatLaunchSearchEntries } from '@/components/settings/chat/chat-launch-search'
import { getChatPermissionSearchEntry } from '@/components/settings/chat/chat-permission-search'
import { getInputPaneSearchEntries } from '@/components/settings/input/input-search'
import { getNotificationsPaneSearchEntries } from '@/components/settings/notifications/notifications-search'
import { getShortcutsPaneSearchEntries } from '@/components/settings/shortcuts/shortcuts-search'
import { getUsageDisplaySearchEntries } from '../usage/usage-display-search'
import { getStatsPaneSearchEntries } from '@/components/stats/stats-search'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'
import {
  ChartBar as BarChart3,
  Bell,
  Keyboard,
  Chat as MessageSquare,
  Palette,
  CursorText as TextCursorInput
} from '@phosphor-icons/react'
import type { SettingsNavigationBuildOptions } from './settings-navigation-build-options'

export function buildInterfaceSettingsSections(
  options: SettingsNavigationBuildOptions,
  t: Translate = translate
): SettingsNavSection[] {
  const {
    isMac,
    isWindows,
    isWebClient,
    hostQueuesMessages,
    typedChatPermissions,
    managedBrowserCreationEnabled,
    mobileEmulatorCreationEnabled,
    showWorkspaceCardLayout,
    worktreeCardStyleInSettings,
    floatingWorkspaceShortcutsActive,
    workspaceBoardAvailable = true,
    showLocalNotifications = !isWebClient
  } = options
  const showDesktopOnlySettings = !isWebClient
  return [
    {
      id: 'appearance',
      title: t('auto.hooks.useSettingsNavigationMetadata.93d88d20bf', 'Appearance'),
      tabTitle: t('settings.tabs.theme', 'Interface theme'),
      description: t('settings.tabs.theme', 'Interface theme'),
      icon: Palette,
      searchEntries: getAppearancePaneSearchEntries(options),
      group: 'interface'
    },
    {
      id: 'appearance-fonts',
      title: t('settings.tabs.fonts', 'Font & zoom'),
      description: t('auto.components.settings.AppearancePane.657a7230a2', 'Interface font'),
      icon: Palette,
      searchEntries: [...getTypographyEntries(), ...getZoomEntries()],
      group: 'interface'
    },
    {
      id: 'appearance-window',
      title: t('auto.components.settings.AppearancePane.e90c5d745a', 'Window & sidebar'),
      description: t(
        'auto.components.settings.AppearancePane.windowSidebarSummary',
        'Window, sidebar and file explorer'
      ),
      icon: Palette,
      searchEntries: [
        ...getWindowSearchEntries({
          showSystemTray: showDesktopOnlySettings && !isMac,
          showMenuBarIcon: showDesktopOnlySettings && isMac,
          showTilingWindowMode: showDesktopOnlySettings && !isMac && !isWindows,
          showWorkspaceCardLayout
        }),
        ...(worktreeCardStyleInSettings ? [getWorktreeCardStyleEntry()] : [])
      ],
      group: 'interface'
    },
    {
      id: 'chat-style',
      title: t('settings.tabs.chatStyle', 'Chat appearance'),
      description: t('settings.chat.description', 'Choose how chats look and behave.'),
      icon: MessageSquare,
      searchKeywords: [t('settings.appearance.chat.title', 'Chat UI')],
      searchEntries: getChatAppearanceSearchEntries(t),
      group: 'interface'
    },
    {
      id: 'chat',
      title: t('settings.tabs.chatBehavior', 'Chat behavior'),
      description: t('settings.chat.description', 'Choose how chats look and behave.'),
      icon: MessageSquare,
      searchEntries: [
        ...(showDesktopOnlySettings ? getChatLaunchSearchEntries(t) : []),
        getChatPermissionSearchEntry(typedChatPermissions),
        ...getChatTurnActivitySearchEntries(t),
        ...getChatBehaviorSearchEntries(t).filter(
          (entry) => hostQueuesMessages || entry.targetSectionId !== 'chat-queue-follow-ups'
        ),
        ...(showDesktopOnlySettings
          ? [getChatNamingSearchEntry(), getChatInlineVisualsSearchEntry()]
          : [])
      ],
      group: 'interface'
    },
    {
      id: 'input',
      tabTitle: t('settings.tabs.input', 'Input behavior'),
      title: t('auto.hooks.useSettingsNavigationMetadata.0c6ee88a5f', 'Input & Editing'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.1f452cbd4c',
        'Selection and editing behavior.'
      ),
      icon: TextCursorInput,
      searchEntries: getInputPaneSearchEntries(),
      group: 'interface'
    },
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'notifications',
            title: t('auto.hooks.useSettingsNavigationMetadata.2eece16ad1', 'Notifications'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.7682607591',
              'Native desktop notifications for agent and terminal events.'
            ),
            icon: Bell,
            searchEntries: getNotificationsPaneSearchEntries({
              includeLocalNotifications: showLocalNotifications
            }),
            group: 'interface'
          }
        ]
      : []),
    {
      id: 'shortcuts',
      title: t('auto.hooks.useSettingsNavigationMetadata.94295ebfb3', 'Shortcuts'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.dcd0d9b74f',
        'Keyboard shortcuts for common actions.'
      ),
      icon: Keyboard,
      searchKeywords: ['hotkeys', 'keybinds', 'keybindings', 'keymaps'],
      searchEntries: getShortcutsPaneSearchEntries({
        includeManagedBrowser: managedBrowserCreationEnabled,
        includeMobileEmulator: mobileEmulatorCreationEnabled,
        includeFloatingWorkspace: floatingWorkspaceShortcutsActive,
        includeWorkspaceBoard: workspaceBoardAvailable
      }),
      group: 'interface'
    },
    {
      id: 'stats',
      tabTitle: t('settings.usageDisplay.overview', 'Usage overview'),
      title: t('auto.hooks.useSettingsNavigationMetadata.d72a58b5b9', 'Stats & Usage'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.b351014180',
        'Orca stats plus Claude, Codex, OpenCode, Muse token analytics and Grok subscription usage.'
      ),
      icon: BarChart3,
      searchEntries: getStatsPaneSearchEntries(),
      group: 'interface'
    },
    {
      id: 'usage-display',
      title: t('settings.usageDisplay.title', 'Display settings'),
      description: t(
        'settings.usageDisplay.description',
        'Choose which providers appear in the sidebar usage panel. Hiding some providers also pauses usage updates.'
      ),
      icon: BarChart3,
      searchEntries: getUsageDisplaySearchEntries(options.usageProviderEntries),
      group: 'interface'
    }
  ]
}
