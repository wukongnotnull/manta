import { SettingsInstructions } from '../section-layout/SettingsInstructions'
import { Clock } from '@phosphor-icons/react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { SettingsNavigationRow } from '../form-controls/SettingsNavigationRow'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

export function AutomationsSettingsPane({
  settings,
  updateSettings
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const openAutomationsPage = appStoreActions.openAutomationsPage

  return (
    <div className="space-y-6">
      <SettingsGroup>
        <SettingsSwitchRow
          label={t('auto.components.settings.automations.d92f253d2d', 'Show Automations button')}
          description={t(
            'auto.components.settings.automations.showButtonDescription',
            'Show the Automations shortcut in the sidebar.'
          )}
          checked={settings.showAutomationsButton !== false}
          onChange={() =>
            void updateSettings({
              showAutomationsButton: settings.showAutomationsButton === false
            })
          }
        />
        <SettingsNavigationRow
          icon={<Clock className="size-4" />}
          title={t('auto.components.settings.automations.9cb6e73d53', 'Open automations')}
          description={t(
            'auto.components.settings.automations.openAutomationsDescription',
            'Create schedules and inspect recent runs.'
          )}
          onClick={openAutomationsPage}
        />
      </SettingsGroup>
      <SettingsGroup
        title={t('auto.components.settings.automations.howItWorksTitle', 'How Automations work')}
        description={t(
          'auto.components.settings.automations.howItWorksDescription',
          'Schedule agent runs and review their results together.'
        )}
        bodyClassName="pt-3"
      >
        <SettingsInstructions
          steps={[
            {
              key: 'define',
              title: t('auto.components.settings.automations.defineStepTitle', 'Describe the work'),
              description: t(
                'auto.components.settings.automations.defineStepDescription',
                'Choose a project, agent, prompt, and schedule.'
              )
            },
            {
              key: 'run',
              title: t('auto.components.settings.automations.runStepTitle', 'Orca starts each run'),
              description: t(
                'auto.components.settings.automations.runStepDescription',
                'Each run starts in a fresh workspace.'
              )
            },
            {
              key: 'review',
              title: t(
                'auto.components.settings.automations.reviewStepTitle',
                'Review the results'
              ),
              description: t(
                'auto.components.settings.automations.reviewStepDescription',
                'Inspect recent runs and continue the work whenever you need to.'
              )
            }
          ]}
        />
      </SettingsGroup>
    </div>
  )
}
