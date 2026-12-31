import type { SettingsSearchEntry } from '../search/settings-search'
import {
  BROWSER_CLIENT_HOSTED_REMOTE_SETTINGS_TARGET_ID,
  BROWSER_SSH_WORKSPACE_ROUTING_SETTINGS_TARGET_ID,
  BROWSER_TERMINAL_LINK_ACTIONS_SETTINGS_TARGET_ID
} from '../navigation/settings-navigation-types'
import { isMacUserAgent } from '@/app-shell/platform/user-agent-platform'
import { getBrowserPaneSearchEntries } from './browser-search'
import type { BrowserShortcutPlatform } from './routing/browser-terminal-link-action-search'
import { getBrowserUsePaneSearchEntries } from './use/browser-use-search'
import { getBrowserPasswordsSearchEntry } from './passwords/browser-passwords-copy'
import { getBrowserMemorySaverSearchEntry } from './browser-memory-saver-search'
import { getBrowserExtensionsSearchEntry } from './extensions/browser-extensions-search'
import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

const getMacBrowserPaneSearchEntries = createLocalizedCatalog(() =>
  getBrowserPaneSearchEntries({ isMac: true })
)
const getNonMacBrowserPaneSearchEntries = createLocalizedCatalog(() =>
  getBrowserPaneSearchEntries({ isMac: false })
)

export function getCachedBrowserPaneSearchEntries(
  platform: BrowserShortcutPlatform = { isMac: isMacUserAgent() }
): SettingsSearchEntry[] {
  return platform.isMac ? getMacBrowserPaneSearchEntries() : getNonMacBrowserPaneSearchEntries()
}

const BROWSER_PANE_SEARCH_ENTRY_INDEX = {
  homePage: 0,
  searchEngine: 1,
  defaultZoom: 2,
  linkRouting: 3,
  linkRoutingModifier: 4,
  terminalLinkActions: 5,
  localhostLabels: 6,
  sessionCookies: 7,
  clientHostedRemote: 8,
  sshWorkspaceRouting: 9,
  userAgent: 10,
  sitePermissions: 11,
  profileScope: 12,
  linkRoutingBackground: 13,
  linkPlacement: 14
} as const

export type BrowserPaneSearchEntryKey = keyof typeof BROWSER_PANE_SEARCH_ENTRY_INDEX

export function getBrowserPaneSearchEntry(
  key: BrowserPaneSearchEntryKey,
  platform?: BrowserShortcutPlatform
): SettingsSearchEntry {
  return getCachedBrowserPaneSearchEntries(platform)[BROWSER_PANE_SEARCH_ENTRY_INDEX[key]]
}

export function getBrowserPaneSettingKeywords(
  key: BrowserPaneSearchEntryKey,
  platform?: BrowserShortcutPlatform
): string[] | undefined {
  return getBrowserPaneSearchEntry(key, platform)?.keywords
}

export const getBrowserPaneSearchGroups = createLocalizedCatalog(() => {
  const get = (key: BrowserPaneSearchEntryKey, targetSectionId?: string): SettingsSearchEntry => {
    const entry = getBrowserPaneSearchEntry(key)
    return targetSectionId ? { ...entry, targetSectionId } : entry
  }
  return {
    browser: [
      get('homePage'),
      get('searchEngine'),
      get('defaultZoom'),
      get('localhostLabels'),
      getBrowserMemorySaverSearchEntry(),
      get('userAgent'),
      get('sitePermissions')
    ],
    'browser-links': [
      get('linkRouting'),
      get('linkRoutingModifier'),
      get('linkRoutingBackground'),
      get('linkPlacement'),
      get('terminalLinkActions', BROWSER_TERMINAL_LINK_ACTIONS_SETTINGS_TARGET_ID),
      {
        title: translate('settings.browser.remoteBrowsing.heading', 'Remote browsing'),
        description: translate(
          'settings.browser.remoteBrowsing.headingDescription',
          'Choose where remote workspace pages render.'
        ),
        targetSectionId: 'browser-remote-browsing'
      },
      get('clientHostedRemote', BROWSER_CLIENT_HOSTED_REMOTE_SETTINGS_TARGET_ID),
      get('sshWorkspaceRouting', BROWSER_SSH_WORKSPACE_ROUTING_SETTINGS_TARGET_ID)
    ],
    'browser-profiles': [
      get('profileScope', 'browser-profile-scope'),
      get('sessionCookies', 'browser-session-cookies'),
      { ...getBrowserPasswordsSearchEntry(), targetSectionId: 'browser-passwords' },
      getBrowserExtensionsSearchEntry()
    ],
    'browser-agent': getBrowserUsePaneSearchEntries()
  }
})

export type BrowserSettingsSection = keyof ReturnType<typeof getBrowserPaneSearchGroups>

export const getBrowserPaneCombinedSearchEntries = createLocalizedCatalog(() =>
  Object.values(getBrowserPaneSearchGroups()).flat()
)
