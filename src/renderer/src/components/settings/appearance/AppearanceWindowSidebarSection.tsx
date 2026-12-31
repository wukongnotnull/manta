import type React from 'react'

import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { TilingModeRestartBanner } from './TilingModeRestartBanner'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import {
  SettingsRow,
  SettingsSegmentedControl,
  SettingsSwitchRow
} from '../form-controls/SettingsFormControls'
import { getLayoutEntries, getFollowSymlinkedDirectoriesEntry } from './appearance-search'
import {
  getSidebarEntries,
  getLeftSidebarAppearanceEntry,
  getShowPinnedWorktreesInGroupsEntry
} from './appearance-sidebar-search'
import { LeftSidebarAppearanceSetting } from './LeftSidebarAppearanceSetting'
import { WorktreeCardStyleSetting } from './WorktreeCardStyleSetting'

import { useTranslate } from '@/i18n/use-translate'
import type { SettingsSearchEntry } from '../search/settings-search'
import { appStoreActions } from '@/store/actions'

type AppearanceWindowSidebarSectionProps = {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  tilingWindowModeEntry?: SettingsSearchEntry
  worktreeCardStyleEntry?: SettingsSearchEntry
  /** Absent when the drawn cards ignore the layout. */
  workspaceCardLayoutEntry?: SettingsSearchEntry
  forceVisiblePrimary?: boolean
}

export function AppearanceWindowSidebarSection({
  settings,
  updateSettings,
  tilingWindowModeEntry,
  worktreeCardStyleEntry,
  workspaceCardLayoutEntry,
  forceVisiblePrimary = false
}: AppearanceWindowSidebarSectionProps): React.JSX.Element {
  const t = useTranslate()
  const setWorktreeCardMode = appStoreActions.setWorktreeCardMode
  const leftSidebarAppearanceEntry = getLeftSidebarAppearanceEntry()
  const sidebarEntries = getSidebarEntries()
  const layoutEntries = getLayoutEntries()
  const followSymlinkEntry = getFollowSymlinkedDirectoriesEntry(t)
  const hasNativeTitleBarOverlay = window.api?.ui?.hasNativeTitleBarOverlay
  const tilingModeRestartPending =
    typeof hasNativeTitleBarOverlay === 'boolean' &&
    (settings.linuxTilingWindowMode === true) !== !hasNativeTitleBarOverlay

  return (
    <>
      {tilingWindowModeEntry && (
        <SearchableSetting
          {...tilingWindowModeEntry}
          className="space-y-2"
          forceVisible={forceVisiblePrimary}
        >
          <SettingsSwitchRow
            label={tilingWindowModeEntry.title}
            description={tilingWindowModeEntry.description}
            checked={settings.linuxTilingWindowMode === true}
            onChange={() =>
              updateSettings({ linuxTilingWindowMode: settings.linuxTilingWindowMode !== true })
            }
          />
          {tilingModeRestartPending ? <TilingModeRestartBanner /> : null}
        </SearchableSetting>
      )}
      <SettingsGroup title={t('auto.components.settings.AppearancePane.dc29f3cc0d', 'Sidebar')}>
        <SearchableSetting
          title={leftSidebarAppearanceEntry.title}
          description={leftSidebarAppearanceEntry.description}
          keywords={leftSidebarAppearanceEntry.keywords}
          className="space-y-2"
          forceVisible={forceVisiblePrimary}
        >
          <LeftSidebarAppearanceSetting settings={settings} updateSettings={updateSettings} />
        </SearchableSetting>

        {worktreeCardStyleEntry ? (
          <WorktreeCardStyleSetting
            entry={worktreeCardStyleEntry}
            settings={settings}
            updateSettings={updateSettings}
            forceVisible={forceVisiblePrimary}
          />
        ) : null}

        {workspaceCardLayoutEntry ? (
          <SearchableSetting
            title={workspaceCardLayoutEntry.title}
            description={workspaceCardLayoutEntry.description}
            keywords={workspaceCardLayoutEntry.keywords}
          >
            <SettingsRow
              label={workspaceCardLayoutEntry.title}
              description={workspaceCardLayoutEntry.description}
              control={
                <SettingsSegmentedControl
                  value={settings.compactWorktreeCards ? 'compact' : 'detailed'}
                  onChange={(value) =>
                    setWorktreeCardMode(value === 'compact' ? 'Compact' : 'Default')
                  }
                  ariaLabel={workspaceCardLayoutEntry.title}
                  options={[
                    {
                      value: 'detailed',
                      label: t(
                        'auto.components.sidebar.SidebarWorkspaceOptionsMenu.cc17bd443b',
                        'Detailed'
                      )
                    },
                    {
                      value: 'compact',
                      label: t(
                        'auto.components.sidebar.SidebarWorkspaceOptionsMenu.25105b28cb',
                        'Compact'
                      )
                    }
                  ]}
                />
              }
            />
          </SearchableSetting>
        ) : null}

        <SearchableSetting
          title={t('auto.components.settings.AppearancePane.e0f9902e18', 'Show Tasks button')}
          description={sidebarEntries[0]?.description}
          keywords={sidebarEntries[0]?.keywords}
        >
          <SettingsSwitchRow
            label={t('auto.components.settings.AppearancePane.e0f9902e18', 'Show Tasks button')}
            checked={settings.showTasksButton !== false}
            onChange={() =>
              updateSettings({ showTasksButton: !(settings.showTasksButton !== false) })
            }
          />
        </SearchableSetting>

        <SearchableSetting
          title={t('auto.components.settings.AppearancePane.7be0027489', 'Show Automations button')}
          description={sidebarEntries[1]?.description}
          keywords={sidebarEntries[1]?.keywords}
        >
          <SettingsSwitchRow
            label={t(
              'auto.components.settings.AppearancePane.7be0027489',
              'Show Automations button'
            )}
            checked={settings.showAutomationsButton !== false}
            onChange={() =>
              updateSettings({
                showAutomationsButton: !(settings.showAutomationsButton !== false)
              })
            }
          />
        </SearchableSetting>

        <SearchableSetting
          title={t('auto.components.settings.AppearancePane.d2b4ddbea0', 'Show Orca Mobile button')}
          description={sidebarEntries[2]?.description}
          keywords={sidebarEntries[2]?.keywords}
        >
          <SettingsSwitchRow
            label={t(
              'auto.components.settings.AppearancePane.d2b4ddbea0',
              'Show Orca Mobile button'
            )}
            // Explain the remaining Toolbox route so hiding the shortcut cannot imply feature removal.
            description={t(
              'auto.components.settings.AppearancePane.61d842eca0',
              'Orca Mobile stays in Toolbox when hidden from the sidebar.'
            )}
            checked={settings.showMobileButton === true}
            onChange={() =>
              updateSettings({ showMobileButton: settings.showMobileButton !== true })
            }
          />
        </SearchableSetting>

        <SearchableSetting
          title={getShowPinnedWorktreesInGroupsEntry().title}
          description={getShowPinnedWorktreesInGroupsEntry().description}
          keywords={getShowPinnedWorktreesInGroupsEntry().keywords}
        >
          <SettingsSwitchRow
            label={t(
              'auto.components.settings.AppearancePane.showPinnedWorktreesInGroups.title',
              'Keep pinned worktrees in their lists'
            )}
            // This opt-in duplicates pinned worktrees into natural groups while preserving Pinned.
            description={t(
              'auto.components.settings.AppearancePane.showPinnedWorktreesInGroups.description',
              'Show pinned worktrees in All, Project, Status and PR as well as Pinned.'
            )}
            checked={settings.showPinnedWorktreesInGroups === true}
            onChange={() =>
              updateSettings({
                showPinnedWorktreesInGroups: !(settings.showPinnedWorktreesInGroups === true)
              })
            }
          />
        </SearchableSetting>
      </SettingsGroup>
      <SettingsGroup
        title={t('auto.components.settings.AppearancePane.8e374ce9a3', 'File explorer')}
      >
        <SearchableSetting
          title={
            layoutEntries[0]?.title ??
            t('auto.components.settings.AppearancePane.7e958ee950', 'Show Git-ignored files')
          }
          description={layoutEntries[0]?.description}
          keywords={layoutEntries[0]?.keywords}
        >
          <SettingsSwitchRow
            label={t(
              'auto.components.settings.AppearancePane.7e958ee950',
              'Show Git-ignored files'
            )}
            description={t(
              'auto.components.settings.AppearancePane.gitIgnoredGlossary',
              'Files matched by .gitignore.'
            )}
            checked={settings.showGitIgnoredFiles ?? true}
            onChange={() =>
              updateSettings({
                showGitIgnoredFiles: !(settings.showGitIgnoredFiles ?? true)
              })
            }
          />
        </SearchableSetting>
        <SearchableSetting {...followSymlinkEntry}>
          <SettingsSwitchRow
            label={followSymlinkEntry.title}
            description={followSymlinkEntry.description}
            checked={settings.followSymlinkedDirectories ?? false}
            onChange={() =>
              updateSettings({
                followSymlinkedDirectories: !settings.followSymlinkedDirectories
              })
            }
          />
        </SearchableSetting>
      </SettingsGroup>
    </>
  )
}
