import { useTranslate } from '@/i18n/use-translate'
import { AI_VAULT_AGENT_LABELS } from '../../../../../shared/ai-vault/contracts/ai-vault-types'
import { CapabilityFilterRow, CapabilitySearchRow } from '../catalog/CapabilityFilterRows'
import { countPluginsFor, type PluginsFilterState } from './plugins-filter'
import { isProjectScope, parentScopeOf, type PluginScopeFilter } from './plugin-scope'
import type { PluginCapabilityGroup } from './plugin-grouping'

function pluginToolLabel(owner: string): string {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the label map is a partial catalog; unknown owners fall back to their id.
  return (AI_VAULT_AGENT_LABELS as Record<string, string>)[owner] ?? owner
}

/** Prototype plugin filters: tool and scope rows, with a sub-scope row while user or project is active. */
export function PluginsFilterSection({
  groups,
  filters,
  totalCount,
  visibleCount,
  onFiltersChange
}: {
  groups: readonly PluginCapabilityGroup[]
  filters: PluginsFilterState
  totalCount: number | null
  visibleCount: number
  onFiltersChange: (next: PluginsFilterState) => void
}): React.JSX.Element {
  const t = useTranslate()
  const tools = [
    ...new Set(groups.flatMap((group) => group.records.map((record) => record.owner)))
  ].sort()
  const parentScope = parentScopeOf(filters.scope)
  const byProject = isProjectScope(filters.scope)
  // Codex and Antigravity installs are user-scoped only; the prototype drops the project chip for them.
  const projectSupported = filters.tool !== 'codex' && filters.tool !== 'antigravity'
  const scopeLabels: Record<string, string> = {
    all: t('auto.components.skills.plugins.scope.all', 'All'),
    user: t('auto.components.skills.plugins.scope.user', 'User'),
    project: t('auto.components.skills.plugins.scope.project', 'Project'),
    builtin: t('auto.components.skills.plugins.scope.builtin', 'Built-in'),
    external: t('auto.components.skills.plugins.scope.external', 'External'),
    shared: t('auto.components.skills.plugins.scope.shared', 'Shared'),
    local: t('auto.components.skills.plugins.scope.local', 'This machine')
  }
  const scopeValue = (scope: PluginScopeFilter): { label: string; count: number } => ({
    label: scopeLabels[scope],
    count: countPluginsFor(groups, filters, { scope })
  })
  const filtered = filters.query.trim() !== '' || filters.tool !== 'all' || filters.scope !== 'all'
  const chooseTool = (tool: string): void => {
    // Project scope is meaningless for tools without project installs; reset like the prototype.
    const scope = (tool === 'codex' || tool === 'antigravity') && byProject ? 'all' : filters.scope
    onFiltersChange({ ...filters, tool, scope })
  }
  return (
    <section
      aria-label={t('auto.components.skills.plugins.filter.sectionLabel', 'Plugin filters')}
      className="mb-5"
    >
      <CapabilitySearchRow
        query={filters.query}
        placeholder={t(
          'auto.components.skills.plugins.searchPlaceholder',
          'Search plugins or their skills'
        )}
        ariaLabel={t('auto.components.skills.plugins.searchLabel', 'Search plugins')}
        resultCount={visibleCount}
        totalCount={totalCount}
        filtered={filtered}
        clearLabel={t('auto.components.skills.SkillsPage.clearFilters', 'Clear filters')}
        onQueryChange={(query) => onFiltersChange({ ...filters, query })}
        onClear={() => onFiltersChange({ query: '', tool: 'all', scope: 'all' })}
      />
      <div className="space-y-2">
        <CapabilityFilterRow
          label={t('auto.components.skills.filter.aiTools', 'AI tools')}
          ariaLabel={t('auto.components.skills.filter.aiTools', 'AI tools')}
          value={filters.tool}
          onChange={chooseTool}
          options={[
            {
              value: 'all',
              label: t('auto.components.skills.filter.allAgents', 'All agents'),
              count: countPluginsFor(groups, filters, { tool: 'all' })
            },
            ...tools.map((tool) => ({
              value: tool,
              label: pluginToolLabel(tool),
              count: countPluginsFor(groups, filters, { tool })
            }))
          ]}
        />
        <CapabilityFilterRow
          label={t('auto.components.skills.plugins.scopeRow', 'Scope')}
          ariaLabel={t('auto.components.skills.plugins.scopeRow', 'Scope')}
          value={parentScope}
          onChange={(scope) => onFiltersChange({ ...filters, scope })}
          options={[
            { value: 'all' as const, ...scopeValue('all') },
            { value: 'user' as const, ...scopeValue('user') },
            ...(projectSupported ? [{ value: 'project' as const, ...scopeValue('project') }] : [])
          ]}
        />
        {parentScope === 'user' ? (
          <CapabilityFilterRow
            label={t('auto.components.skills.plugins.sourceSubRow', 'Origin')}
            ariaLabel={t('auto.components.skills.plugins.sourceSubRow', 'Origin')}
            value={filters.scope}
            onChange={(scope) => onFiltersChange({ ...filters, scope })}
            options={[
              { value: 'builtin' as const, ...scopeValue('builtin') },
              { value: 'external' as const, ...scopeValue('external') }
            ]}
          />
        ) : null}
        {parentScope === 'project' ? (
          <CapabilityFilterRow
            label={t('auto.components.skills.plugins.sharingSubRow', 'Sharing')}
            ariaLabel={t('auto.components.skills.plugins.sharingSubRow', 'Sharing')}
            value={filters.scope}
            onChange={(scope) => onFiltersChange({ ...filters, scope })}
            options={[
              { value: 'shared' as const, ...scopeValue('shared') },
              { value: 'local' as const, ...scopeValue('local') }
            ]}
          />
        ) : null}
      </div>
    </section>
  )
}
