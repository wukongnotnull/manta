import { useTranslate } from '@/i18n/use-translate'
import type { AgentLaunchSettingsView } from './AgentLaunchSettingsCatalog'
import { AgentLaunchDefaultsGroup } from './AgentLaunchDefaultsGroup'
import { DefaultAgentSetting } from './DefaultAgentSetting'
import { AllAgentsPermissionSetting } from '../permissions/AllAgentsPermissionSetting'

export function AgentLaunchSettingsLoading({
  view
}: {
  view: AgentLaunchSettingsView
}): React.JSX.Element {
  const t = useTranslate()
  if (view === 'catalog') {
    return (
      <div
        role="status"
        data-agent-settings-state="pending"
        className="py-6 text-center text-sm text-muted-foreground"
      >
        {t('auto.components.settings.AgentsPane.d83834f5e6', 'Detecting installed agents…')}
      </div>
    )
  }
  return (
    <fieldset data-agent-settings-state="pending" disabled className="min-w-0 space-y-10">
      <AgentLaunchDefaultsGroup
        defaultAgent={<DefaultAgentSetting value={null} loading agents={[]} onChange={() => {}} />}
        permissions={
          <AllAgentsPermissionSetting
            choice={null}
            withoutAutoChoice={null}
            onChange={() => {}}
            onChangeWithoutAuto={() => {}}
          />
        }
      />
    </fieldset>
  )
}
