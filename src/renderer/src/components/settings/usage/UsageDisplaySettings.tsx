import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import {
  SettingsRow,
  SettingsSegmentedControl,
  SettingsSwitchRow
} from '../form-controls/SettingsFormControls'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import type { SettingsSearchEntry } from '../search/settings-search'
import {
  getUsagePercentageDisplayEntry,
  getUsageProviderEntries,
  USAGE_PERCENTAGE_DISPLAY_SETTING_ID
} from './usage-display-search'

export function UsageDisplaySettings({
  entries
}: {
  entries: readonly SettingsSearchEntry[]
}): React.JSX.Element {
  const t = useTranslate()
  const statusBarItems = useAppStoreKey('statusBarItems')
  const usagePercentageDisplay = useAppStoreKey('usagePercentageDisplay')
  const usagePercentageDisplayEntry = getUsagePercentageDisplayEntry()
  const providers = getUsageProviderEntries().filter((provider) =>
    entries.some((entry) => entry.targetSectionId === provider.targetSectionId)
  )
  return (
    <>
      <SettingsGroup>
        <SearchableSetting
          id={USAGE_PERCENTAGE_DISPLAY_SETTING_ID}
          title={usagePercentageDisplayEntry.title}
          description={usagePercentageDisplayEntry.description}
          keywords={usagePercentageDisplayEntry.keywords}
        >
          <SettingsRow
            label={usagePercentageDisplayEntry.title}
            description={usagePercentageDisplayEntry.description}
            control={
              <SettingsSegmentedControl
                ariaLabel={usagePercentageDisplayEntry.title}
                value={usagePercentageDisplay}
                onChange={appStoreActions.setUsagePercentageDisplay}
                options={[
                  {
                    value: 'used',
                    label: t(
                      'auto.components.settings.AppearanceWindowSidebarSection.usagePercentageDisplayUsed',
                      'Used'
                    )
                  },
                  {
                    value: 'remaining',
                    label: t(
                      'auto.components.settings.AppearanceWindowSidebarSection.usagePercentageDisplayRemaining',
                      'Remaining'
                    )
                  }
                ]}
              />
            }
          />
        </SearchableSetting>
      </SettingsGroup>
      <SettingsGroup
        title={t('settings.usageDisplay.providers', 'Providers in the sidebar')}
        description={t(
          'settings.usageDisplay.description',
          'Choose which providers appear in the sidebar usage panel. Hiding some providers also pauses usage updates.'
        )}
      >
        {providers.map(({ id, title, targetSectionId, keywords }) => (
          <SearchableSetting key={id} id={targetSectionId} title={title} keywords={keywords}>
            <SettingsSwitchRow
              label={title}
              checked={statusBarItems.includes(id)}
              onChange={() => {
                appStoreActions.recordFeatureInteraction('usage-tracking')
                appStoreActions.toggleStatusBarItem(id)
              }}
            />
          </SearchableSetting>
        ))}
      </SettingsGroup>
    </>
  )
}
