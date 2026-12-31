import type React from 'react'
import { useRef, useState } from 'react'
import { EditSidebarDialog, getSidebarNavItems } from '../../sidebar/chrome/EditSidebarDialog'
import { getSidebarButtonVisibility } from '../../sidebar/chrome/sidebar-nav-visibility'
import { SettingsNavigationRow } from '../form-controls/SettingsNavigationRow'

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
  getEditSidebarEntry,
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
  const sidebarEditor = getEditSidebarEntry()
  const [editSidebarOpen, setEditSidebarOpen] = useState(false)
  const editSidebarRef = useRef<HTMLButtonElement>(null)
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

        <SearchableSetting {...sidebarEditor} id={sidebarEditor.targetSectionId}>
          <SettingsNavigationRow
            ref={editSidebarRef}
            title={sidebarEditor.title}
            description={sidebarEditor.description}
            onClick={() => setEditSidebarOpen(true)}
          />
          <EditSidebarDialog
            open={editSidebarOpen}
            onOpenChange={setEditSidebarOpen}
            navItems={getSidebarNavItems(getSidebarButtonVisibility(settings), t)}
            returnFocusRef={editSidebarRef}
          />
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
