import { useAppStore } from '@/store/index'

export function openPluginsSettings(): void {
  useAppStore.getState().openPluginsPage()
}

export function togglePluginsSettings(): void {
  const state = useAppStore.getState()
  if (state.activeView === 'plugins') {
    state.closePluginsPage()
    return
  }
  state.openPluginsPage()
}

/** Opens Settings > Keyboard shortcuts from the Extensions page. */
export function openShortcutsSettingsFromPlugins(): void {
  const state = useAppStore.getState()
  state.openSettingsTarget({ pane: 'shortcuts', repoId: null })
  state.openSettingsPage()
}
