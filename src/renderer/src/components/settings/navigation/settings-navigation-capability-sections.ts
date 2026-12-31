import { LinearIcon } from '@/components/icons/LinearIcon'
import { getAccountsPaneSearchEntries } from '@/components/settings/accounts/accounts-search'
import {
  getAgentCatalogSearchEntries,
  getAgentCatalogKeywords
} from '@/components/settings/agents/agent-catalog-search'
import {
  getAgentDefaultsSearchEntries,
  getAgentHistorySearchEntries,
  getAgentsPaneSearchEntries
} from '@/components/settings/agents/agents-search'
import { getComputerUsePaneSearchEntries } from '@/components/settings/computer-use/computer-use-search'
import { getLinearAgentSkillPaneSearchEntries } from '@/components/settings/skills/linear/linear-agent-skill-search'
import { getMcpServersPaneSearchEntries } from '@/components/settings/mcp-servers/mcp-servers-search'
import { getOrchestrationPaneSearchEntries } from '@/components/settings/orchestration/orchestration-search'
import { getVoicePaneSearchEntries } from '@/components/settings/voice/voice-pane-search'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'
import {
  Robot as Bot,
  Microphone as Mic,
  CursorClick as MousePointerClick,
  Network,
  Plug,
  ListBullets,
  UserGear as UserCog
} from '@phosphor-icons/react'
import type { SettingsNavigationBuildOptions } from './settings-navigation-build-options'

export function buildCapabilitySettingsSections(
  {
    isLocalWindowsHost,
    isWebClient,
    isLinearConnected,
    mcpServersAvailable = false,
    promptCacheTimerEnabled = false,
    showZcodeCliSetup = !isWebClient
  }: SettingsNavigationBuildOptions,
  t: Translate = translate
): SettingsNavSection[] {
  const showDesktopOnlySettings = !isWebClient
  return [
    {
      id: 'agent-catalog',
      title: t('settings.pages.agentCatalog', 'Agent catalog'),
      description: t(
        'settings.agentCatalog.searchDescription',
        'Configure defaults and CLI updates, install agents, and customize launch commands.'
      ),
      icon: ListBullets,
      searchKeywords: getAgentCatalogKeywords(),
      searchEntries: [...getAgentDefaultsSearchEntries(), ...getAgentCatalogSearchEntries()],
      group: 'capabilities'
    },
    {
      id: 'agents',
      title: t('settings.pages.agents', 'Behavior & history'),
      tabTitle: t('settings.tabs.runtime', 'Behavior'),
      description: t(
        'settings.agentCatalog.behaviorSearchDescription',
        'Manage agent history and local behavior.'
      ),
      icon: Bot,
      searchEntries: getAgentsPaneSearchEntries({
        includeAgentAwake: !isWebClient,
        includeAgentRuntime: isLocalWindowsHost,
        includeAgentWorkspaceTrust: !isWebClient,
        includeCodexTerminalServerIsolation: !isWebClient,
        includeAgentCacheTimerDuration: promptCacheTimerEnabled
      }),
      group: 'capabilities'
    },
    {
      id: 'agent-history',
      title: t('settings.tabs.history', 'History & cleanup'),
      description: t(
        'settings.agentCatalog.behaviorSearchDescription',
        'Manage agent history and local behavior.'
      ),
      icon: Bot,
      searchEntries: getAgentHistorySearchEntries(showDesktopOnlySettings),
      group: 'capabilities'
    },
    ...(mcpServersAvailable
      ? [
          {
            id: 'mcp-servers',
            title: t('settings.mcpServers.title', 'MCP servers'),
            description: t(
              'settings.mcpServers.description',
              'Servers your agents can use. Changes apply to new sessions.'
            ),
            icon: Plug,
            searchEntries: getMcpServersPaneSearchEntries(t),
            group: 'capabilities' as const
          }
        ]
      : []),
    {
      id: 'accounts',
      title: t('auto.hooks.useSettingsNavigationMetadata.f70ac54d38', 'AI Provider Accounts'),
      description: t(
        'settings.navigation.accounts.description',
        'Switch AI accounts and track provider usage.'
      ),
      icon: UserCog,
      searchEntries: getAccountsPaneSearchEntries({ includeZcodeCliSetup: showZcodeCliSetup }),
      group: 'capabilities'
    },
    {
      id: 'orchestration',
      title: t('auto.hooks.useSettingsNavigationMetadata.58a868e8e4', 'Orchestration'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.cd50cec5d7',
        'Coordinate multiple coding agents through Orca.'
      ),
      icon: Network,
      searchEntries: getOrchestrationPaneSearchEntries({
        includeLocalRuntimeSettings: !isWebClient
      }),
      group: 'capabilities'
    },
    // Expose only with connected Linear; its skill needs linked provider capability.
    ...(isLinearConnected
      ? [
          {
            id: 'linear',
            title: t('auto.hooks.useSettingsNavigationMetadata.linearTitle', 'Linear'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.linearDescription',
              'How Linear works in Orca, setup checklist, agent skill, and example prompts.'
            ),
            icon: LinearIcon,
            searchEntries: getLinearAgentSkillPaneSearchEntries(),
            group: 'capabilities'
          }
        ]
      : []),
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'computer-use',
            tabTitle: t('settings.pages.computerUse', 'Computer use'),
            title: t('auto.hooks.useSettingsNavigationMetadata.b35e92364b', 'Computer Use'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.0059bd17f3',
              'Enable agents to control any app on your computer.'
            ),
            icon: MousePointerClick,
            searchEntries: getComputerUsePaneSearchEntries(),
            group: 'capabilities'
          },
          {
            id: 'voice',
            tabTitle: t('settings.tabs.voice', 'Voice input'),
            title: t('auto.hooks.useSettingsNavigationMetadata.6a50cdcd7c', 'Voice'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.8ac3de82f5',
              'Local speech-to-text dictation with on-device models.'
            ),
            icon: Mic,
            searchEntries: getVoicePaneSearchEntries(),
            group: 'capabilities'
          }
        ]
      : [])
  ]
}
