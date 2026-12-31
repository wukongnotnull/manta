import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { useAppStoreFieldsWhen } from '@/store/use-app-store-keys'
import { focusedChatDockSessionKey } from './chat-dock-session-key'

const targetFields = [
  ...workspaceOwnerKeys,
  'activeView',
  'previousViewBeforePlugins',
  'previousViewBeforeSettings',
  'groupsByWorktree',
  'activeGroupIdByWorktree',
  'unifiedTabsByWorktree'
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
  return view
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
