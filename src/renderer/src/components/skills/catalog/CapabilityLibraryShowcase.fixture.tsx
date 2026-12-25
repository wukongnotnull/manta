import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import type { DiscoveredSkill } from '../../../../../shared/skills/discovery/skills'
import type { DiscoveredPlugin } from '../../../../../shared/skills/discovery/plugins'
import { filterSkills, type SkillsFilterState } from './skills-filter'
import { SkillsFilterSection } from './SkillsFilterSection'
import { CapabilitiesKindTabs } from './CapabilitiesKindTabs'
import { SkillsList } from './SkillsList'
import { UNRESOLVED_OWNER_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { groupPluginsByName } from '../plugins-catalog/plugin-grouping'
import {
  filterPluginGroups,
  NO_PLUGIN_FILTERS,
  type PluginsFilterState
} from '../plugins-catalog/plugins-filter'
import { PluginsFilterSection } from '../plugins-catalog/PluginsFilterSection'
import { PluginsList } from '../plugins-catalog/PluginsList'

function skill(partial: Partial<DiscoveredSkill> & Pick<DiscoveredSkill, 'name'>): DiscoveredSkill {
  return {
    id: `/home/u/.claude/skills/${partial.name}/SKILL.md`,
    description: null,
    providers: ['claude'],
    sourceKind: 'home',
    sourceLabel: 'Claude',
    rootPath: '/home/u/.claude/skills',
    directoryPath: `/home/u/.claude/skills/${partial.name}`,
    skillFilePath: `/home/u/.claude/skills/${partial.name}/SKILL.md`,
    installed: true,
    updatedAt: Date.parse('2026-12-20T10:00:00Z'),
    ...partial
  }
}

const SKILLS: DiscoveredSkill[] = [
  skill({
    name: 'wk-gzh-writer',
    description: '公众号长文写作：从素材到成稿的完整工作流',
    providers: ['claude', 'codex'],
    updatedAt: Date.parse('2026-12-24T08:00:00Z')
  }),
  skill({
    name: 'film',
    sourceKind: 'plugin',
    pluginName: 'wukong-animation',
    description: 'Direct an animated short film end to end',
    providers: ['claude']
  }),
  skill({
    name: 'code-review',
    sourceKind: 'repo',
    description: 'Review the current diff for correctness and style',
    providers: ['agent-skills'],
    rootPath: '/home/u/repo/.agents/skills',
    updatedAt: Date.parse('2026-11-02T10:00:00Z')
  }),
  skill({
    name: 'web-artifacts-builder',
    sourceKind: 'bundled',
    description: 'Build rich web artifacts with React and Tailwind',
    providers: ['claude'],
    updatedAt: null
  }),
  skill({
    name: 'pdf',
    sourceKind: 'plugin',
    pluginName: 'pdf',
    description: 'Extract and inspect PDF documents',
    providers: ['codex']
  }),
  skill({
    name: 'very-long-skill-name-that-should-truncate-gracefully-in-the-row-layout',
    description:
      'A very long description that should truncate instead of wrapping, even when the window is narrow and the row keeps going',
    providers: ['claude']
  })
]

function plugin(
  partial: Partial<DiscoveredPlugin> & Pick<DiscoveredPlugin, 'key' | 'owner'>
): DiscoveredPlugin {
  const name = partial.name ?? partial.key.split('@')[0]!
  return {
    id: `plugin:${partial.owner}:${partial.key}`,
    name,
    description: null,
    version: '1.0.0',
    enabled: true,
    scope: 'user',
    builtin: false,
    marketplace: null,
    installPath: `/home/u/.plugins/${name}`,
    contributions: [],
    updatedAt: null,
    ...partial
  }
}

const PLUGINS: DiscoveredPlugin[] = [
  plugin({
    key: 'wukong-animation@wukong-animation',
    owner: 'claude',
    name: 'wukong-animation',
    version: '0.35.0',
    description: '水墨动画与发布会视频制作',
    marketplace: 'wukong-animation',
    contributions: [
      { kind: 'command', name: 'film' },
      { kind: 'skill', name: 'ink-wash' },
      { kind: 'skill', name: 'director' }
    ]
  }),
  plugin({
    key: 'wukong-animation@wukong-animation',
    owner: 'codex',
    name: 'wukong-animation',
    version: '0.35.0',
    description: '水墨动画与发布会视频制作',
    marketplace: 'wukong-animation',
    contributions: [{ kind: 'skill', name: 'ink-wash' }]
  }),
  plugin({
    key: 'browser@openai-bundled',
    owner: 'codex',
    name: 'browser',
    version: '26.1218.51550',
    builtin: true,
    marketplace: 'openai-bundled'
  }),
  plugin({
    key: 'chrome-devtools-plugin',
    owner: 'antigravity',
    name: 'chrome-devtools-plugin',
    version: '1.14.0',
    description: 'Debug web pages with Chrome DevTools',
    contributions: [
      { kind: 'skill', name: 'a11y-debugging' },
      { kind: 'skill', name: 'chrome-devtools' }
    ]
  }),
  plugin({
    key: 'vercel-plugin@vercel-vercel-plugin',
    owner: 'claude',
    name: 'vercel-plugin',
    version: '0.32.0',
    enabled: false,
    marketplace: 'vercel-vercel-plugin'
  }),
  plugin({
    key: 'team-tools@acme',
    owner: 'claude',
    name: 'team-tools',
    scope: 'project',
    projectPath: '/home/u/repo/acme-web',
    version: '2.1.0',
    description: 'Shared project automations',
    contributions: [{ kind: 'command', name: 'deploy-preview' }]
  }),
  plugin({
    key: 'team-tools@acme',
    owner: 'claude',
    name: 'team-tools',
    scope: 'project',
    projectPath: '/home/u/repo/acme-api',
    version: '2.0.4',
    description: 'Shared project automations'
  }),
  plugin({
    key: 'local-spike@acme',
    owner: 'claude',
    name: 'local-spike',
    scope: 'local',
    projectPath: '/home/u/repo/acme-web',
    version: '0.1.0',
    enabled: null
  })
]

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the showcase seeds the scan-shape prop loosely; rows read only these fields.
const SCAN_RESULT = {
  skills: SKILLS,
  scannedAt: 0,
  sources: [
    { path: '/home/u/.claude/skills', owner: 'claude' },
    { path: '/home/u/repo/.agents/skills', owner: 'shared' },
    { path: '/home/u/.codex/skills', owner: 'codex' }
  ]
} as never

function SkillsShowcase(): React.JSX.Element {
  const [filters, setFilters] = useState<SkillsFilterState>({
    query: '',
    sourceKind: 'all',
    agent: 'all'
  })
  const agentByRootPath = new Map([
    ['/home/u/.claude/skills', 'claude'],
    ['/home/u/repo/.agents/skills', 'shared']
  ])
  const visible = filterSkills(SKILLS, filters, agentByRootPath, new Map())
  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-2 pb-8 sm:px-8">
      <h1 className="mt-0 mb-1 font-prose text-[26px] leading-8 font-medium tracking-tight text-foreground">
        Skills &amp; plugins
      </h1>
      <CapabilitiesKindTabs
        kind="skills"
        ariaLabel="Skills & plugins"
        counts={{ skills: SKILLS.length, plugins: 8, shared: 3 }}
        labels={{ skills: 'Skills', plugins: 'Plugins', shared: 'Shared links' }}
        onChange={() => undefined}
      />
      <SkillsFilterSection
        result={SCAN_RESULT}
        skills={SKILLS}
        filters={filters}
        agentByRootPath={agentByRootPath}
        sourceLabels={new Map()}
        totalCount={SKILLS.length}
        visibleCount={visible.length}
        onFiltersChange={setFilters}
      />
      <SkillsList
        skills={visible}
        allSkills={SKILLS}
        local
        ownerHostId={UNRESOLVED_OWNER_HOST_ID}
        agentByRootPath={agentByRootPath}
        sourceLabels={new Map()}
        selectedIds={new Set()}
        selectionMode={null}
        deleteSupported
        deleteUnsupportedReason={null}
        onSelectedChange={() => undefined}
        onSelectResults={() => undefined}
        onShare={() => undefined}
        onDelete={() => undefined}
      />
    </div>
  )
}

function PluginsShowcase(): React.JSX.Element {
  const [filters, setFilters] = useState(NO_PLUGIN_FILTERS)
  const groups = groupPluginsByName(PLUGINS)
  const visible = filterPluginGroups(groups, filters)
  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-2 pb-8 sm:px-8">
      <h1 className="mt-0 mb-1 font-prose text-[26px] leading-8 font-medium tracking-tight text-foreground">
        Skills &amp; plugins
      </h1>
      <CapabilitiesKindTabs
        kind="plugins"
        ariaLabel="Skills & plugins"
        counts={{ skills: 6, plugins: groups.length, shared: 3 }}
        labels={{ skills: 'Skills', plugins: 'Plugins', shared: 'Shared links' }}
        onChange={() => undefined}
      />
      <PluginsFilterSection
        groups={groups}
        filters={filters}
        totalCount={groups.length}
        visibleCount={visible.length}
        onFiltersChange={setFilters}
      />
      <PluginsList groups={visible} scope={filters.scope} />
    </div>
  )
}

function PluginsProjectShowcase(): React.JSX.Element {
  const [filters, setFilters] = useState<PluginsFilterState>({
    ...NO_PLUGIN_FILTERS,
    scope: 'project'
  })
  const groups = groupPluginsByName(PLUGINS)
  const visible = filterPluginGroups(groups, filters)
  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-2 pb-8 sm:px-8">
      <PluginsFilterSection
        groups={groups}
        filters={filters}
        totalCount={groups.length}
        visibleCount={visible.length}
        onFiltersChange={setFilters}
      />
      <PluginsList groups={visible} scope={filters.scope} />
    </div>
  )
}

export const skills = defineFixture({
  width: 900,
  render: () => <SkillsShowcase />
})

export const plugins = defineFixture({
  width: 900,
  render: () => <PluginsShowcase />
})

export const pluginsByProject = defineFixture({
  width: 900,
  render: () => <PluginsProjectShowcase />
})
