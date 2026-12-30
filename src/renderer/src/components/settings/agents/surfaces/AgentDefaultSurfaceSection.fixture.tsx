import { useState } from 'react'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import type { AgentDefaultSurface } from '../../../../../../shared/native-chat/settings/native-chat-appearance-settings'
import type { AgentPermissionChoice } from '../../../../../../shared/agent-launch/permissions/tui-agent-permission-choice'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import { getAgentCatalog } from '@/lib/agent-catalog/agent-catalog'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { useAppStore } from '../../../../store'
import {
  AgentLaunchDefaultsGroup,
  AgentLaunchDefaultsLeadingRowContext
} from '../launch/AgentLaunchDefaultsGroup'
import { DefaultAgentSetting } from '../launch/DefaultAgentSetting'
import { AllAgentsPermissionSetting } from '../permissions/AllAgentsPermissionSetting'
import { AgentDefaultSurfaceSection } from './AgentDefaultSurfaceSection'

function LiveSurfaceSection({
  initialChoice
}: {
  initialChoice: AgentPermissionChoice
}): React.JSX.Element {
  const settings = useAppStoreKey('settings')
  const [agent, setAgent] = useState<GlobalSettings['defaultTuiAgent']>('claude')
  const [choice, setChoice] = useState(initialChoice)
  const [withoutAutoChoice, setWithoutAutoChoice] = useState<AgentPermissionChoice>('own')
  if (!settings) {
    throw new Error('The surface fixture requires settings.')
  }
  return (
    <div className="settings-view-shell p-4">
      <AgentLaunchDefaultsLeadingRowContext
        value={<AgentDefaultSurfaceSection settings={settings} />}
      >
        <AgentLaunchDefaultsGroup
          defaultAgent={
            <DefaultAgentSetting
              value={agent}
              agents={getAgentCatalog().slice(0, 4)}
              onChange={setAgent}
            />
          }
          permissions={
            <AllAgentsPermissionSetting
              choice={choice}
              withoutAutoChoice={withoutAutoChoice}
              onChange={setChoice}
              onChangeWithoutAuto={setWithoutAutoChoice}
            />
          }
        />
      </AgentLaunchDefaultsLeadingRowContext>
    </div>
  )
}

function surfaceFixture(
  surface: AgentDefaultSurface,
  width = 720,
  initialChoice: AgentPermissionChoice = 'full-access'
) {
  return defineFixture({
    width,
    store: {
      settings: {
        ...getDefaultSettings('/home/fixture'),
        agentDefaultSurface: surface,
        agentDefaultSurfaceChosen: true
      },
      updateSettingsOrThrow: async (updates: Partial<GlobalSettings>) => {
        const settings = useAppStore.getState().settings
        if (settings) {
          useAppStore.setState({ settings: { ...settings, ...updates } })
        }
      }
    },
    render: () => <LiveSurfaceSection initialChoice={initialChoice} />
  })
}

export const chat = surfaceFixture('chat')
export const terminal = surfaceFixture('terminal')
export const autoPermissions = surfaceFixture('chat', 720, 'auto')
export const narrow = surfaceFixture('chat', 320)
