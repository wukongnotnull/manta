import type { PluginHostListEntry } from '../../../../../shared/plugins/plugin-list-entry'
import { isWorkspaceScopedPluginContext } from '../../../../../shared/plugins/contributions/plugin-command-contribution'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { canShowRightSidebarForView } from '@/components/right-sidebar/visibility/right-sidebar-visibility'
import type { AppState } from '@/store/types'

/** Only these statuses back the Adds rows with Orca's live registrations, so a "try it" does what it says. */
export function isPluginContributionLive(
  plugin: PluginHostListEntry | null
): plugin is PluginHostListEntry {
  return (
    plugin?.status === 'running' || plugin?.status === 'idle' || plugin?.status === 'restarting'
  )
}

export function pluginCommandUnavailableReason(
  command: { context?: string },
  activeWorktreeId: string | null,
  t: Translate = translate
): string | null {
  if (isWorkspaceScopedPluginContext(command.context) && !activeWorktreeId) {
    return t(
      'auto.components.settings.PluginContributionActionCommand.needsWorkspace',
      'Needs an open workspace'
    )
  }
  return null
}

type PluginHostViewState = Pick<
  AppState,
  'activeView' | 'previousViewBeforePlugins' | 'previousViewBeforeSettings'
>

/** The view behind the Plugins page and Settings, whichever of the two is stacked on the other. */
function viewBehindPlugins(state: PluginHostViewState): AppState['activeView'] {
  const behind = (view: AppState['activeView']): AppState['activeView'] =>
    view === 'plugins'
      ? state.previousViewBeforePlugins
      : view === 'settings'
        ? state.previousViewBeforeSettings
        : view
  return behind(behind(state.activeView))
}

export function leavePluginsForWorkspace(
  state: PluginHostViewState & Pick<AppState, 'setActiveView'>
): void {
  const view = viewBehindPlugins(state)
  if (view !== state.activeView) {
    state.setActiveView(view)
  }
}

/** The right sidebar paints only over an open workspace, so leaving Plugins must land on one. */
export function pluginPanelUnavailableReason(
  state: PluginHostViewState & Pick<AppState, 'activeWorktreeId'>
): string | null {
  if (!canShowRightSidebarForView(viewBehindPlugins(state)) || !state.activeWorktreeId) {
    return translate(
      'auto.components.settings.PluginContributionActionPanel.needsWorkspace',
      'Needs an open workspace'
    )
  }
  return null
}
