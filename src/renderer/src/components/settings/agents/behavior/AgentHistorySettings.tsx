import { useTranslate } from '@/i18n/use-translate'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import type { SettingsHostScope } from '../../host-scope/settings-host-scope'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { CodexHistorySharingSetting } from './CodexHistorySharingSetting'
import { DeleteAgentHistoryWithWorkspaceSetting } from './DeleteAgentHistoryWithWorkspaceSetting'

export function AgentHistorySettings({
  settings,
  updateSettings,
  hostScope,
  includeDeletion = false
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
  hostScope: SettingsHostScope
  includeDeletion?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <SettingsGroup title={t('settings.content.historyAccess', 'History sharing')}>
        <CodexHistorySharingSetting
          settings={settings}
          updateSettings={updateSettings}
          hostScope={hostScope}
        />
      </SettingsGroup>
      {includeDeletion && !isPairedWebClientWindow() ? (
        <SettingsGroup title={t('settings.content.deleteWorkspace', 'When deleting a workspace')}>
          <DeleteAgentHistoryWithWorkspaceSetting settings={settings} hostScope={hostScope} />
        </SettingsGroup>
      ) : null}
    </>
  )
}
