import { pageViewKeys, selectPageView } from '@/lib/workspace/visible-app-view'
import { useCallback, useSyncExternalStore } from 'react'
import { useStore } from 'zustand'
import { useAppStateView } from '@/store/retained-views/app-state-view'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { WorktreeGroupBy } from '../../../../../../shared/sidebar-list/row-types'
import { useFocusedAgentPaneKey } from '../../workspace-card/activity/focused-agent-row-highlight'
import {
  hasVisibleRootSessionForPaneKey,
  resolveCollapsePreserveWorktreeId
} from './active-worktree-collapse-preserve'

const NOOP_UNSUBSCRIBE = (): void => {}

export function useCollapsePreserveWorktreeId(
  worktreeId: string | null,
  groupBy: WorktreeGroupBy
): string | null {
  const activeView = useAppStoreFields(pageViewKeys, selectPageView)
  const needsFocusedSession = activeView === 'terminal' && groupBy === 'repo' && worktreeId !== null
  const focusedPaneKey = useFocusedAgentPaneKey(needsFocusedSession ? worktreeId : '')
  const store = useAppStateView()
  const projection = useStore(store, (state) => state.agentStatusByPaneKey.projection)
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!needsFocusedSession || !focusedPaneKey || !worktreeId) {
        return NOOP_UNSUBSCRIBE
      }
      return projection.subscribe(`list\0${worktreeId}`, listener)
    },
    [needsFocusedSession, focusedPaneKey, worktreeId, projection]
  )
  const snapshot = useCallback(() => {
    if (!needsFocusedSession || !focusedPaneKey || !worktreeId) {
      return false
    }
    return hasVisibleRootSessionForPaneKey(projection.list(worktreeId), focusedPaneKey)
  }, [needsFocusedSession, focusedPaneKey, worktreeId, projection])
  const hasFocusedProjectSession = useSyncExternalStore(subscribe, snapshot, snapshot)
  return resolveCollapsePreserveWorktreeId({
    activeView,
    worktreeId,
    groupBy,
    hasFocusedProjectSession
  })
}
