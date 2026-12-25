import { isMainWindow } from '@/lib/workspace/ownership/window-ownership-client'
import type { PersistedUIState } from '../../../../shared/orca-profiles/persisted-ui-state-types'
import type { TopLevelView } from '../../../../shared/ui-chrome/ui-chrome-types'

type ActiveViewUnloadState = {
  activeView: TopLevelView
  persistedUIReady: boolean
}

export function selectPersistedActiveView(
  state: Pick<ActiveViewUnloadState, 'activeView'>
): TopLevelView {
  // Manta lands on the new-session page, so quitting there restores it like any other view.
  return state.activeView
}

export function buildActiveViewUnloadPatch(
  state: ActiveViewUnloadState
): Partial<PersistedUIState> {
  // Startup unload must not replace the saved view with defaults before hydration, and secondary windows never overwrite main's view.
  return state.persistedUIReady && isMainWindow()
    ? { activeView: selectPersistedActiveView(state) }
    : {}
}
