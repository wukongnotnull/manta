import { useTranslate } from '@/i18n/use-translate'
import { getLinearUsageExamples } from '@/lib/work-items/linear/linear-usage-examples'
import { ORCA_LINEAR_SKILL_NAME } from '@/lib/skills/installation/agent-feature-skill-names'
import { SettingsExampleList, SettingsUsageHelp } from '../../section-layout/SettingsUsageHelp'
import { LINEAR_HELP_ID } from './linear-agent-skill-search'

export function LinearUsageHelp(): React.JSX.Element {
  const t = useTranslate()
  return (
    <SettingsUsageHelp
      id={LINEAR_HELP_ID}
      title={t('settings.help.linear', 'Linear help')}
      description={t(
        'auto.components.settings.LinearAgentSkillGuide.noteLinkedBody',
        'Ticket actions work best in a worktree created from Tasks so the issue stays linked as context.'
      )}
    >
      <p className="text-settings-detail leading-relaxed text-muted-foreground">
        {t(
          'auto.components.settings.LinearAgentSkillGuide.noteSlashBody',
          'In chat, use /orca-linear (or ask in plain language) so the agent loads the skill for that turn.'
        )}
      </p>
      <SettingsExampleList
        examples={getLinearUsageExamples()}
        slashCommand={`/${ORCA_LINEAR_SKILL_NAME}`}
      />
    </SettingsUsageHelp>
  )
}
