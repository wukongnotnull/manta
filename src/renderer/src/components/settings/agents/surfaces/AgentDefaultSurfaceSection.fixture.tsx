import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import type { AgentDefaultSurface } from '../../../../../../shared/native-chat/settings/native-chat-appearance-settings'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { useAppStore } from '../../../../store'
import { AgentDefaultSurfaceSection } from './AgentDefaultSurfaceSection'

function LiveSurfaceSection(): React.JSX.Element {
  const settings = useAppStoreKey('settings')
  if (!settings) {
    throw new Error('The surface fixture requires settings.')
  }
  return (
    <div className="settings-view-shell p-4">
      <AgentDefaultSurfaceSection settings={settings} />
    </div>
  )
}

function surfaceFixture(surface: AgentDefaultSurface, width = 640) {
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
    render: () => <LiveSurfaceSection />
  })
}

export const chat = surfaceFixture('chat')
export const terminal = surfaceFixture('terminal')
export const narrow = surfaceFixture('chat', 320)
