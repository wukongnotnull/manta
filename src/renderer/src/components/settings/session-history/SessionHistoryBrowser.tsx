import { useEffect } from 'react'
import AiVaultPanel from '@/components/right-sidebar/ai-vault/panel/AiVaultPanel'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { watchArchiveChanges } from '@/lib/agent-session/archive/host-archive-client'
import { leaveSettingsThen } from '../page/settings-leave-guard'

function opened() {
  const inSettings = () => useAppStore.getState().activeView === 'settings'
  if (inSettings()) {
    void leaveSettingsThen(inSettings, () => {
      appStoreActions.closeSettingsPage()
      appStoreActions.setActiveView('terminal')
    })
  }
}
export default function SessionHistoryBrowser() {
  useEffect(() => watchArchiveChanges(() => {}), [])
  return (
    <div className="flex h-[60dvh] min-h-0 flex-col overflow-hidden rounded-lg border border-border">
      <AiVaultPanel showTitle={false} onSessionOpened={opened} />
    </div>
  )
}
