import { useContext } from 'react'
import { PlusMinus } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import { Button } from '@/components/ui/button'
import { DiffLineCounts } from '../../right-sidebar/source-control/listing/diff-line-counts'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'

export function NativeChatActivityChangesSection({
  worktreeId
}: {
  worktreeId: string
}): React.JSX.Element {
  const t = useTranslate()
  const status = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const lineTotal = useAppStoreEntry('gitBranchLineTotalByWorktree', worktreeId)
  const fileCount = status?.length ?? 0
  const dockSessionKey = useContext(NativeChatViewTabContext)?.conversation ?? null
  const openSourceControl = (): void => {
    if (dockSessionKey) {
      appStoreActions.openChatDockKind(dockSessionKey, 'changes')
    }
  }
  if (fileCount === 0) {
    return (
      <p className="m-0 pt-1 text-footnote text-chat-hint">
        {t('components.native-chat.activity.noChanges', 'No uncommitted changes')}
      </p>
    )
  }
  return (
    <div className="flex items-center justify-between gap-2 pt-1">
      <Button
        type="button"
        variant="panel-section"
        size="xs-compact"
        aria-label={t('components.native-chat.activity.openSourceControl', 'Open Source Control')}
        onClick={openSourceControl}
        className="-ml-1 min-w-0 justify-start"
      >
        <PlusMinus className="size-3.5 text-chat-hint" />
        {lineTotal ? <DiffLineCounts added={lineTotal.added} removed={lineTotal.removed} /> : null}
        <span className="truncate text-control-xs text-chat-hint">
          {t('components.native-chat.activity.filesChanged', '{{count}} files', {
            count: fileCount
          })}
        </span>
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="xs"
        onClick={openSourceControl}
        className="shrink-0"
      >
        {t('components.native-chat.activity.openSourceControl', 'Open Source Control')}
      </Button>
    </div>
  )
}
