import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsSearchEntry } from '../search/settings-search'
import { translateSearchKeyword } from '../search/settings-search-keywords'

export function getChatAgentLaunchEntry(t: Translate = translate): SettingsSearchEntry {
  return {
    targetSectionId: 'chat-agent-launch',
    title: t('settings.chat.launch.agents', 'Default launch mode per agent'),
    description: t(
      'settings.chat.launch.agentsDescription',
      'Choose whether each agent opens in Chat UI or its CLI.'
    ),
    keywords: [
      ...translateSearchKeyword('settings.appearance.chat.title', 'Chat UI', undefined, t),
      ...translateSearchKeyword('settings.chat.providers.searchCli', 'CLI', undefined, t),
      ...translateSearchKeyword('settings.chat.providers.searchTerminal', 'terminal', undefined, t),
      ...translateSearchKeyword('settings.chat.providers.searchAgents', 'agents', undefined, t),
      ...translateSearchKeyword(
        'settings.chat.providers.title',
        'Providers',
        { aliases: ['provider'] },
        t
      ),
      ...translateSearchKeyword(
        'settings.agents.chatChoiceTitle',
        'Open as chat or CLI',
        undefined,
        t
      ),
      ...translateSearchKeyword(
        'settings.agents.chatChoiceDescription',
        'Open each agent in chat or its CLI.',
        undefined,
        t
      )
    ]
  }
}
