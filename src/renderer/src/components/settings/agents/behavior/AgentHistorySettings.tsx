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
  return (
    <SettingsGroup>
      <CodexHistorySharingSetting
        settings={settings}
        updateSettings={updateSettings}
        hostScope={hostScope}
      />
      {includeDeletion && !isPairedWebClientWindow() ? (
        <DeleteAgentHistoryWithWorkspaceSetting settings={settings} hostScope={hostScope} />
      ) : null}
    </SettingsGroup>
  )
}
