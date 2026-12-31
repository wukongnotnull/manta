import { translate } from '@/i18n/i18n'
import {
  getUsageExampleSearchKeywords,
  translateSearchKeyword
} from '../../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

export const LINEAR_HELP_ID = 'linear-help'

export const getLinearAgentSkillPaneSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate('auto.components.settings.linear.agent.skill.search.title', 'Linear'),
    description: translate(
      'auto.components.settings.linear.agent.skill.search.description',
      'Linear skill status, usage examples, and links to Task Sources setup.'
    ),
    keywords: [
      ...translateSearchKeyword(
        'auto.components.settings.linear.agent.skill.search.linear',
        'linear'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.linear.agent.skill.search.tickets',
        'tickets'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.linear.agent.skill.search.issues',
        'issues'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.linear.agent.skill.search.skill',
        'skill'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.linear.agent.skill.search.orcaLinear',
        'orca-linear'
      )
    ]
  },
  {
    targetSectionId: LINEAR_HELP_ID,
    title: translate('settings.help.linear', 'Linear help'),
    description: translate(
      'auto.components.settings.LinearAgentSkillPane.howToUseDescription',
      'Click to copy a prompt for a linked worktree with the Linear skill installed.'
    ),
    keywords: [
      ...getUsageExampleSearchKeywords(),
      ...translateSearchKeyword(
        'auto.components.settings.LinearAgentSkillGuide.noteSlashTitle',
        'Mention /orca-linear'
      )
    ]
  }
])
