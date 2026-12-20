import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../shared/worktree/types'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import {
  buildNativeChatWorktreeMenuItems,
  importExternalWorktreeForMenu
} from '../native-chat/composer/controls/native-chat-worktree-menu-items'

export async function resolvePrimaryWorktreeForNewSession(
  repoId: string,
  hostId: ExecutionHostId
): Promise<Worktree | null> {
  const findPrimary = (): Worktree | null => {
    const state = useAppStore.getState()
    const items = buildNativeChatWorktreeMenuItems(
      selectWorktreesByRepo(state)[repoId] ?? [],
      state.detectedWorktreesByRepo[repoId]?.worktrees,
      hostId
    )
    return (
      items.find((item) => item.worktree.isMainWorktree)?.worktree ?? items[0]?.worktree ?? null
    )
  }
  const existing = findPrimary()
  if (existing) {
    return existing
  }
  try {
    await useAppStore.getState().fetchWorktrees(repoId, { executionHostId: hostId })
  } catch {
    // Recheck cache below.
  }
  return findPrimary()
}

export async function resolveExistingWorktreeForNewSession(
  repoId: string,
  hostId: ExecutionHostId,
  worktreeId: string
): Promise<Worktree | null> {
  const state = useAppStore.getState()
  const items = buildNativeChatWorktreeMenuItems(
    selectWorktreesByRepo(state)[repoId] ?? [],
    state.detectedWorktreesByRepo[repoId]?.worktrees,
    hostId
  )
  const matched = items.find((item) => item.worktree.id === worktreeId)
  if (!matched) {
    return null
  }
  if (!matched.needsImport) {
    return matched.worktree
  }
  const imported = await importExternalWorktreeForMenu({
    repoId,
    hostId,
    worktree: matched.worktree
  })
  if (!imported.ok) {
    toast.error(
      translate(
        'components.native-chat.worktreeMenu.importFailed',
        'Could not open external worktree'
      )
    )
    return null
  }
  return imported.worktree
}
