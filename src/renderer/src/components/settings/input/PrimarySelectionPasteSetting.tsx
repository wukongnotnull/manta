import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { isDefaultPrimarySelectionMiddleClickPasteUserAgent } from '@/hooks/clipboard/primary-selection/usePrimarySelectionPaste'
import { GENERAL_SETTING_ANCHORS } from '../general/general-setting-anchors'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { getInputPaneSearchEntries } from './input-search'

export function PrimarySelectionPasteSetting({
  settings,
  updateSettings
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
}): React.JSX.Element {
  const paste = getInputPaneSearchEntries()[0]
  return (
    <SearchableSetting id={GENERAL_SETTING_ANCHORS.middleClickPaste} {...paste}>
      <SettingsSwitchRow
        label={paste.title}
        description={paste.description}
        checked={
          settings.primarySelectionMiddleClickPaste ??
          isDefaultPrimarySelectionMiddleClickPasteUserAgent()
        }
        onChange={(primarySelectionMiddleClickPaste) =>
          updateSettings({ primarySelectionMiddleClickPaste })
        }
      />
    </SearchableSetting>
  )
}
