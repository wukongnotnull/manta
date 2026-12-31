import { artifactsPageEnabled, automationsPageEnabled } from '@/lib/page-availability'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'

export function shouldShowMobileButton(
  settings: Partial<Pick<GlobalSettings, 'showMobileButton'>> | null | undefined
): boolean {
  // Default-off: existing profiles without a choice were migrated to an explicit true on load.
  return settings?.showMobileButton === true
}

export function getSidebarButtonVisibility(settings: GlobalSettings | null) {
  return {
    tasks: settings?.showTasksButton !== false,
    artifacts: artifactsPageEnabled ? settings?.showArtifactsButton === true : null,
    skills: settings?.showSkillsButton === true,
    extensions: isWebClientLocation() ? null : settings?.showPluginsButton === true,
    automations: automationsPageEnabled ? settings?.showAutomationsButton !== false : null,
    mobile: shouldShowMobileButton(settings)
  }
}

export type SidebarButtonVisibility = ReturnType<typeof getSidebarButtonVisibility>
