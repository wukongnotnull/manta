import { useEffect } from 'react'
import { ArchivedSessionsPanel } from '@/components/session-archive/ArchivedSessionsPanel'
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

function AllSessions() {
  useEffect(() => watchArchiveChanges(() => {}), [])
  return <AiVaultPanel showTitle={false} onSessionOpened={opened} />
}

export default function SessionHistoryBrowser({ archived }: { archived: boolean }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border">
      {archived ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
          <ArchivedSessionsPanel onRestored={opened} />
        </div>
      ) : (
        <AllSessions />
      )}
    </div>
  )
}
