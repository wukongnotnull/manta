import { SidePanelEmptyState } from '../SidePanelEmptyState'
import { useEffect, useState } from 'react'
import { DeviceMobile as Smartphone } from '@phosphor-icons/react'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { useTranslate } from '@/i18n/use-translate'

const EmulatorPane = lazyWithPreload(() => import('@/components/emulator-pane/EmulatorPane'), {
  reloadKey: 'native-chat-side-panel-emulator',
  canRecover: () => false
})

function EmbeddedEmulatorHost({
  worktreeId,
  visible
}: {
  worktreeId: string
  visible: boolean
}): React.JSX.Element {
  return (
    <div
      hidden={!visible}
      inert={!visible}
      aria-hidden={!visible}
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
    >
      <EmulatorPane.WithFallback fallback={null} worktreeId={worktreeId} isActive={visible} />
    </div>
  )
}

/** Each visited workspace keeps its pane mounted so switching sessions does not stop its emulator. */
export function NativeChatSidePanelEmulator({
  worktreeId,
  visible
}: {
  worktreeId: string | null
  visible: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [panelWorktreeIds, setPanelWorktreeIds] = useState<string[]>(() =>
    worktreeId ? [worktreeId] : []
  )
  useEffect(() => {
    if (!worktreeId) {
      return
    }
    setPanelWorktreeIds((current) =>
      current.includes(worktreeId) ? current : [...current, worktreeId]
    )
  }, [worktreeId])

  return (
    <>
      {panelWorktreeIds.map((id) => (
        <EmbeddedEmulatorHost key={id} worktreeId={id} visible={visible && id === worktreeId} />
      ))}
      {worktreeId ? null : (
        <SidePanelEmptyState
          icon={Smartphone}
          title={t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        />
      )}
    </>
  )
}
