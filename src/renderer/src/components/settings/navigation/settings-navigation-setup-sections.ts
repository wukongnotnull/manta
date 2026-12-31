import {
  SquaresFour as Blocks,
  Broom as BrushCleaning,
  UserCircle as CircleUserRound,
  DeviceMobile as Smartphone,
  Folder,
  PencilSimple,
  Terminal
} from '@phosphor-icons/react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavSection } from './settings-navigation-types'
import type { SettingsNavigationBuildOptions } from './settings-navigation-build-options'
import {
  getGeneralPaneSearchEntries,
  getGeneralCliSearchEntries,
  getGeneralWorkspaceSearchDescriptors
} from '../general/general-search'
import { getAdvancedSearchEntry } from '../advanced/advanced-search'
import { getGeneralEditorSearchDescriptors } from '../editor/general-editor-search'
import { getDefaultWorktreeHostSearchEntry } from '../general/default-worktree-host-search'
import { getGeneralProjectRuntimeSearchEntries } from '../general/project-runtime/general-project-runtime-search'
import { getIntegrationsPaneSearchEntries } from '@/components/settings/integrations/integrations-search'
import { getMobileSettingsPaneSearchEntries } from '@/components/settings/mobile/mobile-settings-search'
import { getOrcaAccountSettingsSearchEntries } from '@/components/settings/accounts/orca/orca-account-settings-search'
import { GeneralHomeIcon } from '@/components/settings/page/general-home-icon'
import { getWorkspaceCleanupSettingsSearchEntries } from '@/components/settings/workspace-cleanup/workspace-cleanup-settings-search'

export function buildSetupSettingsSections(
  {
    isLocalWindowsHost,
    isWebClient,
    defaultWorktreeHostAvailable = false,
    accountSelfDeleteAvailable = false,
    showUpdateDelay = true,
    showRemoteServerUpdates = false
  }: SettingsNavigationBuildOptions,
  t: Translate = translate
): SettingsNavSection[] {
  const showDesktopOnlySettings = !isWebClient
  const workspace = getGeneralWorkspaceSearchDescriptors()
  const editor = getGeneralEditorSearchDescriptors()
  const cli = getGeneralCliSearchEntries()
  return [
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'orca-account',
            title: t('auto.components.settings.orcaAccount.title', 'Orca Account'),
            description: t(
              'auto.components.settings.orcaAccount.description',
              'Share work instantly and reach your desktop from Orca Mobile wherever you are.'
            ),
            icon: CircleUserRound,
            searchEntries: [
              ...getOrcaAccountSettingsSearchEntries(),
              ...(accountSelfDeleteAvailable ? [getAdvancedSearchEntry().deleteAccount] : [])
            ],
            group: 'setup'
          }
        ]
      : []),
    {
      id: 'general',
      title: t('auto.hooks.useSettingsNavigationMetadata.13241992bd', 'General'),
      description: t('settings.general.summary', 'Language, tabs, confirmations and app updates.'),
      icon: GeneralHomeIcon,
      searchEntries: getGeneralPaneSearchEntries({
        includeAutomaticUpdates: showDesktopOnlySettings,
        includeUpdateDelay: showUpdateDelay,
        includeRemoteServerUpdates: showRemoteServerUpdates
      }),
      group: 'interface'
    },
    {
      id: 'workspace',
      title: t('settings.pages.workspace', 'Workspace'),
      tabTitle: t('settings.tabs.location', 'Location & apps'),
      description: t('settings.general.openIn.description', 'Apps in a workspace’s Open in menu'),
      icon: Folder,
      searchEntries: workspace.filter(({ page }) => page === 'workspace').map(({ entry }) => entry),
      group: 'setup'
    },
    {
      id: 'worktrees',
      title: t('settings.tabs.worktrees', 'Worktrees'),
      description: t('settings.general.pages.worktrees', 'Worktrees from other tools'),
      icon: Folder,
      searchEntries: [
        ...(defaultWorktreeHostAvailable && !isWebClient
          ? [getDefaultWorktreeHostSearchEntry()]
          : []),
        ...(isLocalWindowsHost ? getGeneralProjectRuntimeSearchEntries() : []),
        ...workspace.filter(({ page }) => page === 'worktrees').map(({ entry }) => entry)
      ],
      group: 'setup'
    },
    ...(
      [
        ['editor', t('settings.tabs.editing', 'Editing & saving')],
        ['editor-diff', t('settings.tabs.diffs', 'Diff view')],
        ['editor-markdown', t('settings.general.editorGroups.markdown', 'Markdown')]
      ] as const
    ).map(([id, title]) => ({
      id,
      title,
      description: t(
        'settings.general.editor.description',
        'Saving, editor, diff and Markdown options'
      ),
      icon: PencilSimple,
      searchEntries: editor.filter(({ page }) => page === id).map(({ entry }) => entry),
      group: 'interface'
    })),
    {
      id: 'cli',
      title: t('settings.pages.cli', 'Manta CLI'),
      description: cli[0].description ?? '',
      icon: Terminal,
      searchEntries: cli,
      group: 'setup'
    },
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'workspace-cleanup',
            tabTitle: t('settings.tabs.cleanup', 'Cleanup'),
            title: t('components.settings.workspaceCleanup.title', 'Workspace Cleanup'),
            description: t(
              'components.settings.workspaceCleanup.description',
              'Orca rechecks for unsaved work before removing workspaces.'
            ),
            icon: BrushCleaning,
            searchEntries: getWorkspaceCleanupSettingsSearchEntries(),
            group: 'setup'
          }
        ]
      : []),
    {
      id: 'integrations',
      tabTitle: t('settings.tabs.services', 'Services'),
      title: t('auto.hooks.useSettingsNavigationMetadata.2b043783ef', 'Integrations'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.33a5e1d597',
        'Connect GitHub, GitLab, Linear, and source-hosting services.'
      ),
      icon: Blocks,
      searchEntries: getIntegrationsPaneSearchEntries(),
      group: 'setup'
    },
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'mobile',
            title: t('auto.hooks.useSettingsNavigationMetadata.1cd25673df', 'Mobile'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.95a1886d94',
              'Control terminals and agents from your phone.'
            ),
            icon: Smartphone,
            searchEntries: getMobileSettingsPaneSearchEntries(),
            group: 'setup'
          }
        ]
      : [])
  ]
}
