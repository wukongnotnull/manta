import { Globe } from '@phosphor-icons/react'
import type { Translate } from '@/i18n/use-translate'
import { getBrowserPaneSearchGroups } from '../browser/browser-pane-search'
import type { SettingsNavSection } from './settings-navigation-types'

export function buildBrowserSettingsSections(t: Translate): SettingsNavSection[] {
  const groups = getBrowserPaneSearchGroups()
  return [
    {
      id: 'browser',
      tabTitle: t('settings.content.browserBasics', 'Browsing'),
      title: t('auto.hooks.useSettingsNavigationMetadata.8c197f74a1', 'Browser'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.e815fd01bd',
        'Home page, link routing, and session cookies.'
      ),
      icon: Globe,
      searchEntries: groups.browser,
      group: 'workflows'
    },
    {
      id: 'browser-links',
      title: t('settings.content.browserLinks', 'Links & remote browsing'),
      description: t(
        'auto.components.settings.BrowserTerminalLinkActionsSetting.descriptionV3',
        'Choose how links and file paths open in terminals and chats.'
      ),
      icon: Globe,
      searchEntries: groups['browser-links'],
      group: 'workflows'
    },
    {
      id: 'browser-profiles',
      title: t('settings.content.browserProfiles', 'Profiles & sign-in'),
      description: t(
        'auto.components.settings.BrowserPane.aa1074bfe9',
        'Manage browser profiles and import cookies from Chrome, Edge, Comet, or other browsers.'
      ),
      icon: Globe,
      searchEntries: groups['browser-profiles'],
      group: 'workflows'
    },
    {
      id: 'browser-agent',
      title: t('settings.content.browserAgent', 'Agent access'),
      description: groups['browser-agent'][0].description ?? '',
      icon: Globe,
      searchEntries: groups['browser-agent'],
      group: 'workflows'
    }
  ]
}
