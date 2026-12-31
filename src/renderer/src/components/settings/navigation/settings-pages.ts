import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavInstallStatus, SettingsNavSection } from './settings-navigation-types'
import { isBotsSettingsSection } from '../bots/bot-settings-section-ids'

// Sidebar pages group the existing sections; each section keeps its own id, visibility and deep links.
export type SettingsPageGroupId =
  | 'common'
  | 'agents'
  | 'workspace'
  | 'workflows'
  | 'connections'
  | 'system'

type SettingsPageDefinition = {
  id: string
  group: SettingsPageGroupId
  titleKey: string
  titleDefault: string
  /** Existing section ids, in navigation order. The first visible one leads the page. */
  members: readonly string[]
}

export const SETTINGS_PAGE_GROUPS: readonly {
  id: SettingsPageGroupId
  titleKey: string
  titleDefault: string
}[] = [
  { id: 'common', titleKey: 'settings.pages.groups.common', titleDefault: 'Common' },
  { id: 'agents', titleKey: 'settings.pages.groups.agents', titleDefault: 'Agents' },
  {
    id: 'workspace',
    titleKey: 'settings.pages.groups.workspace',
    titleDefault: 'Workspace & development'
  },
  { id: 'workflows', titleKey: 'settings.pages.groups.workflows', titleDefault: 'Workflows' },
  {
    id: 'connections',
    titleKey: 'settings.pages.groups.connections',
    titleDefault: 'Connections & sharing'
  },
  { id: 'system', titleKey: 'settings.pages.groups.system', titleDefault: 'System' }
]

function settingsPage(
  group: SettingsPageGroupId,
  id: string,
  titleKey: string,
  titleDefault: string,
  members: readonly string[] = [id]
): SettingsPageDefinition {
  return { group, id, titleKey: `settings.pages.${titleKey}`, titleDefault, members }
}

export const SETTINGS_PAGES: readonly SettingsPageDefinition[] = [
  settingsPage('common', 'general', 'general', 'General'),
  settingsPage('common', 'appearance', 'appearance', 'Appearance', [
    'appearance',
    'appearance-fonts',
    'appearance-window',
    'appearance-status'
  ]),
  settingsPage('common', 'notifications', 'notifications', 'Notifications'),
  settingsPage('common', 'keyboard-shortcuts', 'keyboardShortcuts', 'Keyboard shortcuts', [
    'shortcuts'
  ]),
  settingsPage('common', 'account', 'account', 'Manta account', ['orca-account']),

  settingsPage('agents', 'agent-catalog', 'agentCatalog', 'Agent catalog'),
  settingsPage('agents', 'accounts', 'providerAccounts', 'AI provider accounts'),
  settingsPage('agents', 'usage', 'usage', 'Usage statistics', ['stats']),
  settingsPage('agents', 'chat-voice', 'chatVoice', 'Chat & voice input', [
    'chat-style',
    'chat',
    'voice'
  ]),
  settingsPage('agents', 'agents', 'agents', 'Behavior & history', [
    'agents',
    'agent-history',
    'session-history'
  ]),
  settingsPage('agents', 'computer-use', 'computerUse', 'Computer use', [
    'computer-use',
    'mcp-servers'
  ]),

  settingsPage('workspace', 'workspace', 'workspace', 'Workspace', [
    'workspace',
    'worktrees',
    'workspace-cleanup',
    'floating-workspace'
  ]),
  settingsPage('workspace', 'editor', 'editor', 'Editor & input', [
    'editor',
    'editor-diff',
    'editor-markdown',
    'input'
  ]),
  settingsPage('workspace', 'terminal', 'terminal', 'Terminal', [
    'terminal',
    'terminal-appearance',
    'terminal-interaction',
    'quick-commands',
    'terminal-advanced'
  ]),
  settingsPage('workspace', 'git-review', 'gitReview', 'Git & code review', [
    'git',
    'git-reviews',
    'git-ai'
  ]),
  settingsPage('workspace', 'browser', 'browser', 'Browser', [
    'browser',
    'browser-links',
    'browser-profiles',
    'browser-agent'
  ]),
  settingsPage('workspace', 'mobile-emulator', 'mobileEmulator', 'Mobile device emulator'),

  settingsPage('workflows', 'bots', 'bots', 'Bots'),
  settingsPage('workflows', 'automations', 'automations', 'Automations'),
  settingsPage('workflows', 'orchestration', 'orchestration', 'Multi-agent orchestration'),

  settingsPage('connections', 'integrations', 'integrations', 'Service integrations', [
    'integrations',
    'tasks',
    'linear'
  ]),
  settingsPage('connections', 'remote-hosts', 'remoteHosts', 'Remote hosts', ['servers', 'ssh']),
  settingsPage('connections', 'mobile', 'mobile', 'Mobile connection'),
  settingsPage('connections', 'sharing', 'sharing', 'Manage sharing', [
    'artifacts',
    'share-skills',
    'shared-links'
  ]),

  settingsPage('system', 'privacy-security', 'privacyPermissions', 'Privacy & permissions', [
    'privacy',
    'developer-permissions'
  ]),
  settingsPage('system', 'advanced', 'network', 'Network & compatibility'),
  settingsPage('system', 'cli', 'cli', 'Manta CLI'),
  settingsPage('system', 'experimental', 'experimental', 'Experiments', ['experimental', 'dev'])
]

const PAGE_MEMBER_IDS = new Set(SETTINGS_PAGES.flatMap((page) => page.members))

// Keep previous destinations discoverable after renaming or splitting a page.
function getSearchAliases(t: Translate): Partial<Record<string, string[]>> {
  const workspaceInput = t('settings.pages.workspacesInput', 'Workspaces & input')
  const skillsMcp = t('settings.pages.skillsMcp', 'Skills & MCP')
  return {
    'agent-catalog': [t('settings.searchAliases.catalog', 'Agent catalog')],
    agents: [t('settings.searchAliases.behavior', 'Behavior & history')],
    'chat-style': [t('settings.searchAliases.chat', 'Chat & voice')],
    'computer-use': [t('settings.searchAliases.tools', 'Agent tools')],
    'mcp-servers': [skillsMcp],
    'share-skills': [skillsMcp],
    workspace: [workspaceInput],
    editor: [workspaceInput, t('settings.general.pages.editor', 'Editor and diffs')],
    'mobile-emulator': [t('settings.searchAliases.emulator', 'Mobile emulator')],
    mobile: [t('settings.searchAliases.pair', 'Phone pairing')],
    artifacts: [t('settings.searchAliases.links', 'Sharing & links')],
    privacy: [t('settings.pages.privacySecurity', 'Privacy & security')]
  }
}

export function orderSettingsSections(
  sections: SettingsNavSection[],
  t: Translate
): SettingsNavSection[] {
  const aliases = getSearchAliases(t)
  const pages = buildSettingsPageRows(sections, t)
  return [
    ...pages.flatMap((page) =>
      page.members.map((section, index) => {
        const title = index === 0 ? page.title : section.title
        const tabTitle = page.members.length > 1 ? (section.tabTitle ?? section.title) : undefined
        const keywords = new Set([
          ...(section.searchKeywords ?? []),
          ...(aliases[section.id] ?? []),
          section.title,
          ...(tabTitle ? [tabTitle] : [])
        ])
        keywords.delete(title)
        return { ...section, title, tabTitle, searchKeywords: [...keywords] }
      })
    ),
    ...sections.filter((section) => !PAGE_MEMBER_IDS.has(section.id))
  ]
}

export type SettingsPageRow = {
  id: string
  group: SettingsPageGroupId
  title: string
  icon: SettingsNavSection['icon']
  badge?: string
  installStatus?: SettingsNavInstallStatus
  /** Visible member sections in navigation order; the first is where the row navigates. */
  members: readonly SettingsNavSection[]
  /** Per-bot pages, opened from the Bots page; they highlight the Bots row instead of listing under it. */
  children: readonly SettingsNavSection[]
}

export type SettingsPageNavGroup = {
  id: SettingsPageGroupId
  title: string
  pages: SettingsPageRow[]
}

const INSTALL_STATUS_PRIORITY: readonly SettingsNavInstallStatus[] = [
  'needs-attention',
  'update-available'
]

function pickInstallStatus(
  sections: readonly SettingsNavSection[]
): SettingsNavInstallStatus | undefined {
  for (const status of INSTALL_STATUS_PRIORITY) {
    if (sections.some((section) => section.installStatus === status)) {
      return status
    }
  }
  return sections.length === 1 ? sections[0].installStatus : undefined
}

export function buildSettingsPageRows(
  sections: readonly SettingsNavSection[],
  t: Translate = translate
): SettingsPageRow[] {
  const sectionById = new Map(sections.map((section) => [section.id, section] as const))
  const botSections = sections.filter(
    (section) => section.id !== 'bots' && isBotsSettingsSection(section.id)
  )
  return SETTINGS_PAGES.flatMap((page) => {
    const members = page.members.flatMap((id) => {
      const section = sectionById.get(id)
      return section ? [section] : []
    })
    if (members.length === 0) {
      return []
    }
    const lead = members[0]
    let title = t(page.titleKey, page.titleDefault)
    if (page.id === 'computer-use') {
      title =
        members.length > 1
          ? t('settings.pages.computerMcp', 'Computer use & MCP')
          : (lead.tabTitle ?? lead.title)
    } else if (page.id === 'chat-voice' && !sectionById.has('voice')) {
      title = t('settings.pages.chat', 'Chat')
    }
    return [
      {
        id: page.id,
        group: page.group,
        title,
        icon: lead.icon,
        badge: members.length === 1 ? lead.badge : undefined,
        installStatus: pickInstallStatus(members),
        members,
        children: page.id === 'bots' ? botSections : []
      }
    ]
  })
}

export function buildSettingsPageNavGroups(
  rows: readonly SettingsPageRow[],
  t: Translate = translate
): SettingsPageNavGroup[] {
  return SETTINGS_PAGE_GROUPS.flatMap((group) => {
    const pages = rows.filter((row) => row.group === group.id)
    if (pages.length === 0) {
      return []
    }
    return [
      {
        id: group.id,
        title: t(group.titleKey, group.titleDefault),
        pages
      }
    ]
  })
}

export function findSettingsPageRow(
  rows: readonly SettingsPageRow[],
  sectionId: string
): SettingsPageRow | undefined {
  return rows.find(
    (row) =>
      row.members.some((section) => section.id === sectionId) ||
      row.children.some((child) => child.id === sectionId)
  )
}
