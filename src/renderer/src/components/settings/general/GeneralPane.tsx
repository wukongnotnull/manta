import type React from 'react'
import { useEffect, useRef } from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { appStoreActions } from '@/store/actions'
import { useTranslate } from '@/i18n/use-translate'
import { SHOW_UI_LANGUAGE_SETTING } from '@/i18n/supported-languages'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { AppearanceLanguageSetting } from '../appearance/AppearanceLanguageSetting'
import { RecentTabOrderControl } from '../appearance/RecentTabOrderControl'
import { OrcaUninstallSection } from '../advanced/uninstall/OrcaUninstallSection'
import { GeneralUpdateSettingsSection } from '../updates/GeneralUpdateSettingsSection'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { GeneralSupportStarAction } from './GeneralSupportSection'
import { GeneralConfirmationsSection } from './GeneralConfirmationsSection'
import {
  getGeneralNavigationSearchEntries,
  getGeneralPreviewTabsSearchEntry
} from './general-search'
import type { GeneralSubPage } from './general-sub-pages'

export function getDesktopPlatformFromUserAgent(userAgent: string): 'darwin' | 'win32' | 'other' {
  if (userAgent.includes('Mac')) {
    return 'darwin'
  }
  if (userAgent.includes('Windows')) {
    return 'win32'
  }
  return 'other'
}

export function getTabOrderControlSearchKeywords(
  entries = getGeneralNavigationSearchEntries()
): string[] {
  const entry = entries[0]
  return entry ? [entry.title, entry.description ?? '', ...(entry.keywords ?? [])] : []
}

type GeneralPaneProps = {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  subPage: GeneralSubPage | null
  onSelectSubPage: (page: GeneralSubPage) => void
}

export function GeneralPane({
  settings,
  updateSettings,
  subPage,
  onSelectSubPage
}: GeneralPaneProps): React.JSX.Element {
  const t = useTranslate()
  const tabsEntries = getGeneralNavigationSearchEntries()
  const remoteUpdatesRequested = useRef(false)
  useEffect(() => {
    if (subPage || remoteUpdatesRequested.current) {
      return
    }
    remoteUpdatesRequested.current = true
    // A passive check keeps earlier server failure details.
    appStoreActions
      .refreshRemoteServerUpdates()
      .catch((error: unknown) =>
        console.warn('[remote-server-updates] passive check failed:', error)
      )
  }, [subPage])
  return (
    <>
      {!subPage ? (
        <SettingsGroup title={t('settings.general.interfaceTabs', 'Interface & tabs')}>
          {SHOW_UI_LANGUAGE_SETTING ? (
            <AppearanceLanguageSetting uiLanguage={settings.uiLanguage} forceVisible={false} />
          ) : null}
          <RecentTabOrderControl
            ctrlTabOrderMode={settings.ctrlTabOrderMode ?? 'mru'}
            keywords={getTabOrderControlSearchKeywords(tabsEntries)}
            updateSettings={updateSettings}
          />
          <SearchableSetting
            title={t('settings.general.previewTabs.title', 'Preview tabs')}
            description={t(
              'settings.general.previewTabs.description',
              'Single-click to reuse a preview tab until you edit or pin it.'
            )}
            keywords={getGeneralPreviewTabsSearchEntry().keywords}
          >
            <SettingsSwitchRow
              label={t('settings.general.previewTabs.title', 'Preview tabs')}
              description={t(
                'settings.general.previewTabs.description',
                'Single-click to reuse a preview tab until you edit or pin it.'
              )}
              checked={settings.editorPreviewTabsEnabled ?? true}
              onChange={() =>
                updateSettings({
                  editorPreviewTabsEnabled: !(settings.editorPreviewTabsEnabled ?? true)
                })
              }
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
      {subPage !== 'about' ? (
        <GeneralConfirmationsSection
          settings={settings}
          updateSettings={updateSettings}
          onManage={subPage ? undefined : () => onSelectSubPage('confirmations')}
        />
      ) : null}
      {subPage !== 'confirmations' ? (
        <GeneralUpdateSettingsSection
          headerAction={subPage === 'about' ? <GeneralSupportStarAction /> : undefined}
          about={subPage === 'about'}
          onAbout={() => onSelectSubPage('about')}
        />
      ) : null}
      {subPage === 'about' && !isWebClientLocation() ? (
        <SettingsGroup
          id="advanced-uninstall"
          title={t('settings.uninstall.groupTitle', 'Uninstall')}
        >
          <OrcaUninstallSection />
        </SettingsGroup>
      ) : null}
    </>
  )
}
