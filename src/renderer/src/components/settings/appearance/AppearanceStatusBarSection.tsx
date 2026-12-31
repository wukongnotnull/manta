import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SettingsRow, SettingsSegmentedControl } from '../form-controls/SettingsFormControls'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { useAvailableStatusBarToggles } from '../../status-bar/composition/use-available-status-bar-toggles'
import { getStatusBarToggles } from './appearance-status-bar-search'
import {
  getUsagePercentageDisplayEntry,
  USAGE_PERCENTAGE_DISPLAY_SETTING_ID
} from './appearance-usage-percentage-search'
import { getStatusBarUsageFormatEntry } from './appearance-status-bar-usage-format-search'
import { StatusBarUsageFormatSetting } from './StatusBarUsageFormatSetting'
import { AppearanceStatusBarToggles } from './AppearanceStatusBarToggles'

export function AppearanceStatusBarSection(): React.JSX.Element {
  const t = useTranslate()
  const statusBarItems = useAppStoreKey('statusBarItems')
  const toggleStatusBarItem = appStoreActions.toggleStatusBarItem
  const usagePercentageDisplay = useAppStoreKey('usagePercentageDisplay')
  const setUsagePercentageDisplay = appStoreActions.setUsagePercentageDisplay
  const recordFeatureInteraction = appStoreActions.recordFeatureInteraction
  const visibleStatusBarToggles = useAvailableStatusBarToggles(getStatusBarToggles())
  const usagePercentageDisplayEntry = getUsagePercentageDisplayEntry()
  const statusBarUsageFormatEntry = getStatusBarUsageFormatEntry()
  const statusBarUsageFormat = useAppStoreKey('statusBarUsageFormat')
  const setStatusBarUsageFormat = appStoreActions.setStatusBarUsageFormat
  return (
    <>
      <AppearanceStatusBarToggles
        toggles={visibleStatusBarToggles}
        statusBarItems={statusBarItems}
        toggleStatusBarItem={toggleStatusBarItem}
        recordFeatureInteraction={recordFeatureInteraction}
      />
      <SettingsGroup title={t('settings.content.usageFormat', 'Usage display')}>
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
                onChange={setUsagePercentageDisplay}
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

        <SearchableSetting
          title={statusBarUsageFormatEntry.title}
          description={statusBarUsageFormatEntry.description}
          keywords={statusBarUsageFormatEntry.keywords}
          className="space-y-2"
        >
          <StatusBarUsageFormatSetting
            format={statusBarUsageFormat}
            onChange={setStatusBarUsageFormat}
          />
        </SearchableSetting>
      </SettingsGroup>
    </>
  )
}
