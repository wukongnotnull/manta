import type { GlobalSettings } from '../../shared/settings/global-settings-types'

/** Setting states main stamps on app_opened: one row per session gives adoption without an extra event. */
export function appOpenedSettingProps(settings: GlobalSettings) {
  return {
    agent_dashboard_enabled: settings.experimentalAgentDashboardPopout === true,
    bun_aot_runtime_enabled: settings.experimentalBunAotRuntime === true,
    automatic_account_switching: settings.automaticAccountSwitching === true
  }
}
