import type { SettingsSearchEntry } from '../search/settings-search'
import { getGeneralConfirmationSearchEntries } from './general-confirmations-search'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsNavigationRow } from '../form-controls/SettingsNavigationRow'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { matchesSettingsSearch } from '../search/settings-search'

export function GeneralConfirmationsSection({
  settings,
  updateSettings,
  onManage
}: {
  onManage?: () => void
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const entries = getGeneralConfirmationSearchEntries()
  const rows: (SettingsSearchEntry & { checked: boolean; onChange: () => void })[] = [
    {
      ...entries.pinned,
      checked: settings.confirmClosePinnedTab ?? true,
      onChange: () =>
        updateSettings({ confirmClosePinnedTab: !(settings.confirmClosePinnedTab ?? true) })
    },
    {
      ...entries.running,
      checked: !settings.skipCloseTerminalWithRunningProcessConfirm,
      onChange: () =>
        updateSettings({
          skipCloseTerminalWithRunningProcessConfirm:
            !settings.skipCloseTerminalWithRunningProcessConfirm
        })
    },
    {
      ...entries.workspace,
      checked: !settings.skipDeleteWorktreeConfirm,
      onChange: () =>
        updateSettings({ skipDeleteWorktreeConfirm: !settings.skipDeleteWorktreeConfirm })
    },
    {
      ...entries.automation,
      checked: !settings.skipDeleteAutomationConfirm,
      onChange: () =>
        updateSettings({ skipDeleteAutomationConfirm: !settings.skipDeleteAutomationConfirm })
    },
    {
      ...entries.chat,
      checked: !settings.skipDeleteChatConfirm,
      onChange: () => updateSettings({ skipDeleteChatConfirm: !settings.skipDeleteChatConfirm })
    },
    {
      ...entries.artifact,
      checked: !settings.skipDeleteArtifactConfirm,
      onChange: () =>
        updateSettings({ skipDeleteArtifactConfirm: !settings.skipDeleteArtifactConfirm })
    },
    {
      ...entries.forcePush,
      checked: !settings.skipForcePushConfirm,
      onChange: () => updateSettings({ skipForcePushConfirm: !settings.skipForcePushConfirm })
    }
  ]
  const title = t('settings.general.confirmations.title', 'Confirmations')
  if (onManage) {
    return (
      <SettingsGroup title={title}>
        <SettingsNavigationRow
          title={t('settings.general.manageConfirmations', 'Manage confirmation prompts')}
          description={t(
            'settings.general.confirmationHelp',
            'Choose when to ask before closing, deleting or force pushing.'
          )}
          value={t('settings.general.enabledConfirmations', '{{value0}} enabled', {
            value0: rows.filter((row) => row.checked).length
          })}
          onClick={onManage}
        />
      </SettingsGroup>
    )
  }
  const visibleRows = rows.filter((row) => matchesSettingsSearch(query, row))
  if (visibleRows.length === 0) {
    return null
  }
  return (
    <SettingsGroup id="general-confirmations">
      {visibleRows.map((row) => (
        <SearchableSetting
          key={row.targetSectionId ?? row.title}
          id={row.targetSectionId}
          title={row.title}
          description={row.description}
          keywords={row.keywords}
        >
          <SettingsSwitchRow
            label={row.title}
            description={row.description}
            checked={row.checked}
            onChange={row.onChange}
          />
        </SearchableSetting>
      ))}
    </SettingsGroup>
  )
}
