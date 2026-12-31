import { AGENTS_INSTALLED_SECTION_ID, getAgentSettingsRowId } from './agent-settings-navigation'
import { getAgentCatalog } from '@/lib/agent-catalog/agent-catalog'
import { translate } from '@/i18n/i18n'
import {
  searchKeywords,
  translateSearchKeyword,
  uniqueKeywords
} from '../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

export const getAgentCatalogKeywords = createLocalizedCatalog(() => {
  const keywords = searchKeywords([
    { key: 'auto.components.settings.agents.search.96ba2373b6', fallback: 'agent' },
    { key: 'auto.components.settings.agents.search.167daeb5e9', fallback: 'command' },
    { key: 'auto.components.settings.agents.search.be59907510', fallback: 'override' },
    { key: 'auto.components.settings.agents.search.a6d594c17d', fallback: 'install' },
    { key: 'auto.components.settings.agents.search.f2932bf22b', fallback: 'detected' },
    { key: 'auto.components.settings.agents.search.2afd3b5858', fallback: 'enable' },
    { key: 'auto.components.settings.agents.search.60393e1b17', fallback: 'disable' },
    { key: 'auto.components.settings.agents.search.2e188c771c', fallback: 'hide' },
    { key: 'auto.components.settings.agents.search.87fffe6c20', fallback: 'show' },
    { key: 'auto.components.settings.agents.search.permission', fallback: 'permission' },
    { key: 'auto.components.settings.agents.search.permissions', fallback: 'permissions' },
    { key: 'auto.components.settings.agents.search.yolo', fallback: 'yolo', englishOnly: true },
    { key: 'auto.components.settings.agents.search.manual', fallback: 'manual' },
    { key: 'settings.agents.permissionEachOwn', fallback: "Each agent's own settings" },
    { key: 'components.native-chat.composer.permissionFullAccess', fallback: 'Full access' },
    { key: 'settings.agents.approveForMe', fallback: 'approve for me' },
    {
      key: 'auto.components.settings.agents.search.e2b7c0dcd7',
      fallback: 'github',
      englishOnly: true
    }
  ])

  for (const agent of getAgentCatalog()) {
    keywords.push(...expandAgentSearchText(agent.id), ...expandAgentSearchText(agent.label))
    keywords.push(...expandAgentSearchText(agent.cmd))
  }

  return uniqueKeywords(keywords)
})

function expandAgentSearchText(value: string): string[] {
  const spaced = value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()

  return spaced === value ? [value] : [value, spaced]
}

const AGENT_CHAT_CHOICE_SEARCH_ENTRY_ID = 'agent-chat-choice'

const getAllAgentCatalogSearchEntries = createLocalizedCatalog(() => [
  ...getAgentCatalog().map((agent) => ({
    title: agent.label,
    description: agent.cmd,
    targetSectionId: getAgentSettingsRowId(agent.id),
    keywords: [agent.id, agent.cmd, ...(agent.searchAliases ?? [])]
  })),
  {
    id: AGENT_CHAT_CHOICE_SEARCH_ENTRY_ID,
    targetSectionId: AGENTS_INSTALLED_SECTION_ID,
    title: translate('settings.agents.chatChoiceTitle', 'Open as chat or CLI'),
    description: translate(
      'settings.agents.chatChoiceDescription',
      'Open each agent in chat or its CLI.'
    ),
    keywords: [
      ...translateSearchKeyword('settings.appearance.chat.title', 'Chat UI'),
      ...translateSearchKeyword('settings.chat.providers.searchCli', 'CLI'),
      ...translateSearchKeyword('settings.chat.providers.searchTerminal', 'terminal'),
      ...translateSearchKeyword('settings.chat.providers.title', 'Providers', {
        aliases: ['provider']
      }),
      ...translateSearchKeyword('settings.chat.providers.searchAgents', 'agents')
    ]
  }
])

export function getAgentCatalogSearchEntries({
  includeAgentChatChoice = false
}: {
  includeAgentChatChoice?: boolean
} = {}) {
  return getAllAgentCatalogSearchEntries().filter(
    (entry) =>
      includeAgentChatChoice || !('id' in entry) || entry.id !== AGENT_CHAT_CHOICE_SEARCH_ENTRY_ID
  )
}
