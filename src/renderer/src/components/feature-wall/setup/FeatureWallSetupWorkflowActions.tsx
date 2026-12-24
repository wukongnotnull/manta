import { useMemo } from 'react'
import { toast } from 'sonner'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useAllWorktrees } from '@/store/slices/worktrees/listing/use-worktree-catalog'
import type { Worktree } from '../../../../../shared/worktree/types'
import { translate } from '@/i18n/i18n'

export function setupProjectPrompt(): string {
  return translate(
    'auto.components.feature.wall.FeatureWallSetupWorkflowActions.addProjectFirst',
    "First add a project you'd like to work on."
  )
}

export function promptForSetupProject(openModal: (modal: 'add-repo') => void): void {
  openModal('add-repo')
  toast.message(setupProjectPrompt())
}

export function useSetupTargetWorktree(): Worktree | null {
  const allWorktrees = useAllWorktrees()
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  return useMemo(
    () =>
      allWorktrees.find((worktree) => worktree.id === activeWorktreeId) ?? allWorktrees[0] ?? null,
    [activeWorktreeId, allWorktrees]
  )
}
