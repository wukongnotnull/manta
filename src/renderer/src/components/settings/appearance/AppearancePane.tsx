import type React from 'react'
import { useLayoutEffect } from 'react'

import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'

import {
  AppearanceInterfaceSection,
  AppearanceFontsSection,
  AppearanceSystemSection
} from './AppearanceInterfaceSection'
import { AppearanceWindowSidebarSection } from './AppearanceWindowSidebarSection'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { AppearanceStatusBarSection } from './AppearanceStatusBarSection'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { matchesSettingsSearch } from '../search/settings-search'
import { useAppStore } from '../../../store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  isWorktreeCardStyleInSettings,
  selectDrawsNewWorktreeCards
} from '@/store/appearance/worktree-card-style'
import { getWorktreeCardStyleEntry } from './appearance-worktree-card-style-search'
import { USAGE_PERCENTAGE_DISPLAY_SETTING_ID } from './appearance-usage-percentage-search'
import { getAppIconEntries } from './appearance-app-icon-search'
import { getTilingWindowModeEntry } from './appearance-search'
import { getWorkspaceCardLayoutEntry } from './appearance-sidebar-search'
import { AppIconSelector } from './AppIconSelector'
import { normalizeAppIconId } from '../../../../../shared/app-lifecycle/identity/app-icon'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

type AppearancePaneProps = {
  section: 'appearance' | 'appearance-fonts' | 'appearance-window' | 'appearance-status'
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  applyTheme: (theme: 'system' | 'dark' | 'light') => void
  fontSuggestions: string[]
  onRequestFontSuggestions?: () => void
}

export function AppearancePane({
  section,
  settings,
  updateSettings,
  applyTheme,
  fontSuggestions,
  onRequestFontSuggestions
}: AppearancePaneProps): React.JSX.Element {
  const t = useTranslate()
  const searchQuery = useAppStoreKey('settingsSearchQuery')
  const appearanceAccordionDeepLink = useAppStoreKey('appearanceAccordionDeepLink')
  const clearAppearanceAccordionDeepLink = appStoreActions.clearAppearanceAccordionDeepLink
  const isWebClient = isWebClientLocation()
  // Web clients have no local system tray; require desktop Electron.
  const supportsSystemTray = ['win32', 'linux'].includes(getRendererAppPlatform()) && !isWebClient
  const isDesktopMac = getRendererAppPlatform() === 'darwin' && !isWebClient
  const tilingWindowModeEntry =
    getRendererAppPlatform() === 'linux' && !isWebClient ? getTilingWindowModeEntry(t) : undefined
  // The new card style ignores the layout, and switching it would reset the user's card picks.
  const drawsNewWorktreeCards = useAppStore(selectDrawsNewWorktreeCards)
  const workspaceCardLayoutEntry = drawsNewWorktreeCards ? undefined : getWorkspaceCardLayoutEntry()
  const worktreeCardStyleEntry = isWorktreeCardStyleInSettings(settings)
    ? getWorktreeCardStyleEntry()
    : undefined

  useLayoutEffect(() => {
    if (!appearanceAccordionDeepLink || section !== 'appearance-status') {
      return
    }
    clearAppearanceAccordionDeepLink()
    const frameId = requestAnimationFrame(() => {
      document
        .getElementById(USAGE_PERCENTAGE_DISPLAY_SETTING_ID)
        ?.scrollIntoView({ block: 'nearest' })
    })
    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [appearanceAccordionDeepLink, clearAppearanceAccordionDeepLink, section])
  const primary = { settings, updateSettings, forceVisiblePrimary: searchQuery.trim() === '' }
  if (section === 'appearance-fonts') {
    return (
      <SettingsGroup>
        <AppearanceFontsSection
          {...primary}
          fontSuggestions={fontSuggestions}
          onRequestFontSuggestions={onRequestFontSuggestions}
        />
      </SettingsGroup>
    )
  }
  if (section === 'appearance-status') {
    return <AppearanceStatusBarSection />
  }
  if (section === 'appearance-window') {
    return (
      <>
        <SettingsGroup title={t('settings.tabs.window', 'Window')}>
          <AppearanceSystemSection
            settings={settings}
            updateSettings={updateSettings}
            isDesktopMac={isDesktopMac}
            supportsSystemTray={supportsSystemTray}
          />
        </SettingsGroup>
        <AppearanceWindowSidebarSection
          {...primary}
          tilingWindowModeEntry={tilingWindowModeEntry}
          worktreeCardStyleEntry={worktreeCardStyleEntry}
          workspaceCardLayoutEntry={workspaceCardLayoutEntry}
        />
      </>
    )
  }
  const appIconMatches = matchesSettingsSearch(searchQuery, getAppIconEntries())
  return (
    <>
      <AppearanceInterfaceSection {...primary} applyTheme={applyTheme} />
      {appIconMatches ? (
        <SettingsGroup>
          <SearchableSetting
            title={t('auto.components.settings.AppearancePane.907888cd09', 'App icon')}
            description={t(
              'auto.components.settings.AppearancePane.0cd9b8228f',
              'Appears in the Dock and window switcher.'
            )}
            keywords={getAppIconEntries().flatMap((entry) => [
              entry.title,
              entry.description ?? '',
              ...(entry.keywords ?? [])
            ])}
            className="py-4"
          >
            <AppIconSelector
              value={normalizeAppIconId(settings.appIcon)}
              onChange={(appIcon) => updateSettings({ appIcon })}
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
    </>
  )
}
