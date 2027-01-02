import { getArtifactsSettingsSearchEntries } from '@/components/settings/artifacts/artifacts-settings-search'
import { buildBrowserSettingsSections } from './settings-navigation-browser-sections'
import {
  getCommitMessageAiPaneSearchEntries,
  getHostedReviewCreationDefaultsSearchEntry
} from '@/components/settings/source-control/commit-message-ai-search'
import { getFloatingWorkspaceSearchEntries } from '@/components/settings/floating-workspaces/floating-workspace-search'
import { getGitProviderApiBudgetSearchEntries } from '@/components/settings/source-control/git-provider-api-budget-search'
import { getGitPaneSearchEntries } from '@/components/settings/source-control/git-search'
import { getMobileEmulatorSearchEntries } from '@/components/settings/mobile/emulator/mobile-emulator-search'
import { getQuickCommandsPaneSearchEntries } from '@/components/settings/quick-commands/quick-commands-search'
import { getShareSkillsSettingsSearchEntries } from '@/components/settings/skills/sharing/share-skills-settings-search'
import {
  getTerminalAppearanceSearchEntries,
  type getTerminalSearchGroups
} from '../terminal/terminal-search'
import { getTasksPaneSearchEntries } from '@/components/settings/tasks/tasks-search'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'
import {
  Archive,
  BookOpen,
  Files,
  ClockCounterClockwise as History,
  GitBranch,
  Link,
  ListChecks,
  Layout as PanelsTopLeft,
  Play,
  Terminal as SquareTerminal,
  Devices as TabletSmartphone
} from '@phosphor-icons/react'
import type { SettingsNavigationBuildOptions } from './settings-navigation-build-options'

export function buildWorkflowSettingsSections(
  { isWebClient, floatingWorkspaceInSettings }: SettingsNavigationBuildOptions,
  terminalPaneSearchEntries: ReturnType<typeof getTerminalSearchGroups>,
  t: Translate = translate
): SettingsNavSection[] {
  const showDesktopOnlySettings = !isWebClient
  return [
    {
      id: 'artifacts',
      tabTitle: t('settings.tabs.artifacts', 'Artifacts'),
      title: t('auto.hooks.useSettingsNavigationMetadata.artifactsTitle', 'Artifacts'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.artifactsDescription',
        'Share HTML and Markdown files with your team and manage their public links.'
      ),
      icon: Files,
      searchEntries: getArtifactsSettingsSearchEntries(),
      group: 'workflows',
      badge: t('auto.hooks.useSettingsNavigationMetadata.40d80bad8a', 'Beta')
    },
    {
      id: 'share-skills',
      tabTitle: t('settings.tabs.skills', 'Skills'),
      title: t('auto.hooks.useSettingsNavigationMetadata.shareSkillsTitle', 'Share Skills'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.shareSkillsDescription',
        'Share your skills with an unlisted link. Anyone who has it can install them.'
      ),
      // Match the skills sidebar/page icon in its settings entry.
      icon: BookOpen,
      searchEntries: getShareSkillsSettingsSearchEntries(),
      group: 'workflows',
      badge: t('auto.hooks.useSettingsNavigationMetadata.40d80bad8a', 'Beta')
    },
    // Bots run on this computer, so their links are managed here, beside skill links.
    // Skill links show without bots; the pane explains bot links when bots are off.
    ...(!isWebClient
      ? [
          {
            id: 'shared-links',
            tabTitle: t('settings.tabs.links', 'Published links'),
            title: t('settings.sharedLinks.title', 'Shared links'),
            description: t('settings.sharedLinks.description', "Links you've published."),
            icon: Link,
            searchEntries: [
              {
                title: t('settings.sharedLinks.title', 'Shared links'),
                keywords: [
                  t('settings.sharedLinks.keywordBots', 'bots'),
                  t('settings.sharedLinks.keywordSkills', 'skills'),
                  t('settings.sharedLinks.keywordShare', 'share')
                ]
              }
            ],
            group: 'workflows' as const
          }
        ]
      : []),
    {
      id: 'conversation-history',
      tabTitle: t('sidebar.sessionArchive.all', 'All sessions'),
      title: t('settings.pages.sessions', 'Session management'),
      description: t(
        'sidebar.sessionArchive.historyHint',
        'Find, resume or delete earlier conversations.'
      ),
      icon: History,
      searchKeywords: [t('sidebar.sessionArchive.history', 'Session history')],
      searchEntries: [],
      group: 'workflows'
    },
    {
      id: 'archived-sessions',
      title: t('sidebar.sessionArchive.title', 'Archived sessions'),
      description: t(
        'sidebar.sessionArchive.description',
        'Search, restore or delete archived sessions.'
      ),
      icon: Archive,
      searchEntries: [],
      group: 'workflows'
    },
    {
      id: 'session-history',
      tabTitle: t('settings.tabs.search', 'Session search'),
      title: t('sessionHistory.settings.title', 'Agent Session Search'),
      description: t(
        'sessionHistory.settings.description',
        'Search agent conversations and actions here and on paired servers.'
      ),
      icon: History,
      searchEntries: [
        {
          title: t('sessionHistory.settings.indexComputers', 'Search inside sessions'),
          description: t(
            'sessionHistory.settings.searchDescription',
            'Turn on session search for this computer and paired servers, or clear search data.'
          )
        }
      ],
      group: 'workflows'
    },
    {
      id: 'git',
      tabTitle: t('settings.content.gitBranches', 'Branches & changes'),
      title: t('auto.hooks.useSettingsNavigationMetadata.09607cb0fe', 'Git & Source Control'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.ab4b21b58e',
        'Branch naming, base refs, and Git AI Author.'
      ),
      icon: GitBranch,
      searchEntries: getGitPaneSearchEntries(),
      group: 'workflows'
    },
    {
      id: 'git-reviews',
      title: t('settings.content.gitReviews', 'Code review'),
      description: t(
        'settings.content.gitReviewsDescription',
        'Create and refresh pull requests and check API limits.'
      ),
      icon: GitBranch,
      searchEntries: [
        getHostedReviewCreationDefaultsSearchEntry(),
        ...getGitProviderApiBudgetSearchEntries()
      ],
      group: 'workflows'
    },
    {
      id: 'git-ai',
      title: t('settings.content.gitAI', 'AI actions'),
      description: t(
        'auto.components.settings.SourceControlAiActionRecipeDefaults.cf01d41bce',
        'Agent, CLI arguments, and command template used by each Source Control AI button.'
      ),
      icon: GitBranch,
      searchEntries: getCommitMessageAiPaneSearchEntries(),
      group: 'workflows'
    },
    {
      id: 'tasks',
      title: t('auto.hooks.useSettingsNavigationMetadata.85f4fd7710', 'Task Sources'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.tasksDescription',
        'Connect providers, install the Linear skill, and choose what appears in Tasks.'
      ),
      icon: ListChecks,
      searchEntries: getTasksPaneSearchEntries(),
      group: 'workflows'
    },
    {
      id: 'terminal',
      title: t('auto.hooks.useSettingsNavigationMetadata.a9fb10afca', 'Terminal'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.c33bfd664c',
        'Shells, renderer, sessions, and terminal behavior.'
      ),
      icon: SquareTerminal,
      tabTitle: t('settings.tabs.basic', 'Basics'),
      searchEntries: terminalPaneSearchEntries.basic,
      group: 'workflows'
    },
    {
      id: 'terminal-appearance',
      title: t('settings.tabs.terminalAppearance', 'Terminal appearance'),
      tabTitle: t('settings.pages.appearance', 'Appearance'),
      description: t('settings.tabs.terminalLook', 'Terminal fonts, themes and cursor.'),
      icon: SquareTerminal,
      searchEntries: getTerminalAppearanceSearchEntries({
        showDesktopThemeImports: showDesktopOnlySettings
      }),
      group: 'workflows'
    },
    {
      id: 'terminal-interaction',
      title: t('auto.components.settings.TerminalPane.82e19f00f0', 'Terminal interaction'),
      tabTitle: t('settings.tabs.interaction', 'Interaction'),
      description: t('settings.tabs.terminalInput', 'Scrolling, mouse and clipboard behavior.'),
      icon: SquareTerminal,
      searchEntries: terminalPaneSearchEntries.interaction,
      group: 'workflows'
    },
    {
      id: 'terminal-advanced',
      title: t('auto.components.settings.TerminalPane.5e5f06c82c', 'Advanced'),
      description: t(
        'auto.components.settings.TerminalPane.72bc9334a0',
        'Terminal renderer behavior for live panes and new panes.'
      ),
      icon: SquareTerminal,
      searchEntries: terminalPaneSearchEntries.advanced,
      group: 'workflows'
    },
    {
      id: 'quick-commands',
      title: t('auto.hooks.useSettingsNavigationMetadata.3fc3db144f', 'Quick Commands'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.42ae40842f',
        'Saved terminal commands, scoped globally or per project.'
      ),
      icon: Play,
      searchEntries: getQuickCommandsPaneSearchEntries(),
      group: 'workflows'
    },
    ...(showDesktopOnlySettings ? buildBrowserSettingsSections(t) : []),
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'mobile-emulator',
            title: t('auto.hooks.useSettingsNavigationMetadata.1e761cff2b', 'Mobile Emulator'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.3d65d3f1b9',
              'Configure mobile emulator support for Orca and coding agents.'
            ),
            icon: TabletSmartphone,
            searchEntries: getMobileEmulatorSearchEntries(),
            group: 'workflows'
          }
        ]
      : []),
    ...(floatingWorkspaceInSettings
      ? [
          {
            id: 'floating-workspace',
            title: t('auto.hooks.useSettingsNavigationMetadata.65b19f5bde', 'Floating Workspace'),
            // Web settings never carry the cohort, so this section only exists on desktop.
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.2d0659f6f0',
              'Global terminal, browser, and markdown tabs.'
            ),
            icon: PanelsTopLeft,
            searchEntries: getFloatingWorkspaceSearchEntries({
              includeBrowser: showDesktopOnlySettings
            }),
            group: 'workflows' as const
          }
        ]
      : [])
  ]
}
