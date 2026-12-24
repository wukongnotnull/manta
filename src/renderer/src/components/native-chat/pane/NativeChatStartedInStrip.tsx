import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'

/** Origin line at the top of a chat, after the prototype: which workspace the session runs in. */
export function NativeChatStartedInStrip({
  ownerWorktreeId
}: {
  ownerWorktreeId: string | null | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const worktree = useWorktreeById(ownerWorktreeId ?? null)
  if (!worktree) {
    return null
  }
  return (
    <div className="shrink-0 px-6 pb-1 text-xs text-chat-hint select-none">
      {t('components.native-chat.startedIn', 'Started in {{name}}', {
        name: worktree.displayName
      })}
    </div>
  )
}
