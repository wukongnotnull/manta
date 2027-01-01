import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { useAppStore } from '@/store'
import { selectVisibleAppView } from '@/lib/workspace/visible-app-view'
import type { AppState } from '@/store/types'
import { useAppStoreFieldsWhen } from '@/store/use-app-store-keys'
import { focusedChatDockSessionKey } from './chat-dock-session-key'
import {
  SEAM_TAB_MAP_FIELDS,
  SEAM_WORKSPACE_RECORD_FIELDS
} from '@/store/workspace-layout/seam-record-fields'

const targetFields = [
  ...workspaceOwnerKeys,
  'activeView',
  'activePendingCreationId',
  'pendingWorktreeCreations',
  'previousViewBeforePlugins',
  'previousViewBeforeSettings',
  SEAM_WORKSPACE_RECORD_FIELDS[0],
  SEAM_WORKSPACE_RECORD_FIELDS[2],
  SEAM_TAB_MAP_FIELDS[1]
] as const

type TargetState = Pick<AppState, (typeof targetFields)[number]>

export function extensionTabSourceView(state: TargetState): AppState['activeView'] {
  let view = state.activeView
  for (let depth = 0; depth < 2; depth++) {
    if (view === 'plugins') {
      view = state.previousViewBeforePlugins
    } else if (view === 'settings') {
      view = state.previousViewBeforeSettings
    }
  }
  return selectVisibleAppView({
    activeView: view,
    activeWorktreeId: state.activeWorktreeId,
    activePendingCreationId: state.activePendingCreationId,
    pendingWorktreeCreations: state.pendingWorktreeCreations
  })
}

function targetSession(state: TargetState): string | null {
  return focusedChatDockSessionKey(state, extensionTabSourceView(state))
}

export function useExtensionTabTargetSessionKey(enabled = true): string | null {
  return useAppStoreFieldsWhen(enabled && !isWebClientLocation(), targetFields, targetSession, null)
}

export function extensionTabTargetSessionKey(): string | null {
  return isWebClientLocation() ? null : targetSession(useAppStore.getState())
}

export function canOpenExtensionTab(): boolean {
  return extensionTabTargetSessionKey() !== null
}
