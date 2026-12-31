import { artifactsPageEnabled, automationsPageEnabled } from '@/lib/page-availability'
import type { SettingsSearchEntry } from '../search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'
import { translateSearchKeyword } from '../search/settings-search-keywords'

export const getLeftSidebarAppearanceEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  title: translate(
    'auto.components.settings.appearance.search.leftSidebarAppearance.0a5d3677f0',
    'Sidebar appearance'
  ),
  description: translate(
    'auto.components.settings.appearance.search.leftSidebarAppearance.tintDescription',
    'To follow terminal colors, choose Match Terminal for the light or dark theme.'
  ),
  keywords: [
    ...translateSearchKeyword('auto.components.settings.appearance.search.5bff6a2ef0', 'sidebar'),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.leftSidebarAppearance.project',
      'project'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.leftSidebarAppearance.background',
      'background'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.leftSidebarAppearance.tint',
      'tint'
    )
  ]
}))

export const getWorkspaceCardLayoutEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  title: translate(
    'auto.components.settings.appearance.search.workspaceCardLayout.fc7c945fd9',
    'Workspace card layout'
  ),
  description: translate(
    'auto.components.settings.appearance.search.workspaceCardLayout.description',
    'Workspace cards can use compact or detailed layouts.'
  ),
  keywords: [
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.compact',
      'compact'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.compactDisplay',
      'compact display'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.workspaceCards',
      'workspace cards'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.worktreeCards',
      'worktree cards'
    ),
    ...translateSearchKeyword('auto.components.settings.appearance.search.5bff6a2ef0', 'sidebar'),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.cardLayout',
      'card layout'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.workspaceOptions',
      'workspace options'
    ),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.workspaceCardLayout.detailed',
      'detailed'
    )
  ]
}))

export const getShowPinnedWorktreesInGroupsEntry = createLocalizedCatalog(
  (): SettingsSearchEntry => ({
    title: translate(
      'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.title',
      'Keep pinned worktrees in their lists'
    ),
    description: translate(
      'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.description',
      'Show pinned worktrees in All, Project, Status and PR as well as Pinned.'
    ),
    keywords: [
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.pinned',
        'pinned'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.worktree',
        'worktree'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.workspace',
        'workspace'
      ),
      ...translateSearchKeyword('auto.components.settings.appearance.search.5bff6a2ef0', 'sidebar'),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.all',
        'all'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.project',
        'project'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.status',
        'status'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.pr',
        'pr'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.appearance.search.showPinnedWorktreesInGroups.duplicate',
        'duplicate'
      )
    ]
  })
)

export const getSidebarShortcutTitles = createLocalizedCatalog(() => [
  ...translateSearchKeyword(
    'auto.components.settings.AppearancePane.e0f9902e18',
    'Show Tasks button'
  ),
  ...(automationsPageEnabled
    ? translateSearchKeyword(
        'auto.components.settings.AppearancePane.7be0027489',
        'Show Automations button'
      )
    : []),
  ...translateSearchKeyword(
    'auto.components.settings.AppearancePane.d2b4ddbea0',
    'Show Manta Mobile button',
    { aliases: ['Show Mobile button'] }
  ),
  ...(artifactsPageEnabled
    ? translateSearchKeyword(
        'auto.components.settings.artifacts.09f41ce46c',
        'Show artifacts button'
      )
    : []),
  ...translateSearchKeyword(
    'auto.components.settings.shareSkills.showButton',
    'Show Skills button'
  ).flatMap((label) => (/[“”「」]/.test(label) ? [label, label.replace(/[“”「」]/g, '')] : [label]))
])

export const getEditSidebarEntry = createLocalizedCatalog(() => ({
  targetSectionId: 'edit-sidebar',
  title: translate('sidebar.more.editDialogTitle', 'Edit sidebar'),
  description: translate(
    'sidebar.more.editDialogDescription',
    'Choose which navigation items appear in the sidebar. Hidden items remain available under More.'
  ),
  keywords: [
    ...getSidebarShortcutTitles(),
    ...translateSearchKeyword('auto.components.settings.appearance.search.5bff6a2ef0', 'sidebar'),
    ...translateSearchKeyword('auto.components.settings.appearance.search.648eeada79', 'hide'),
    ...translateSearchKeyword(
      'auto.components.settings.appearance.search.58f4e22fa2',
      'automation'
    ),
    ...translateSearchKeyword('auto.components.settings.appearance.search.6cf5f54ce1', 'button'),
    ...translateSearchKeyword('auto.components.settings.appearance.search.ac79fe4a04', 'show'),
    ...translateSearchKeyword('auto.components.settings.appearance.search.74618577c7', 'mobile'),
    ...translateSearchKeyword('auto.components.settings.appearance.search.0d5a74b606', 'tasks'),
    ...(automationsPageEnabled
      ? translateSearchKeyword(
          'auto.components.settings.appearance.search.b186f3cefb',
          'automations'
        )
      : []),
    ...(artifactsPageEnabled
      ? translateSearchKeyword('auto.components.settings.artifacts.keywordArtifacts', 'artifacts')
      : []),
    ...translateSearchKeyword('auto.components.settings.shareSkills.keywordSkills', 'skills')
  ]
}))

export const getSidebarEntries = createLocalizedCatalog((): SettingsSearchEntry[] => [
  getLeftSidebarAppearanceEntry(),
  getEditSidebarEntry(),
  getShowPinnedWorktreesInGroupsEntry()
])
