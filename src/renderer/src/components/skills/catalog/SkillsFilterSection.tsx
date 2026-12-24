import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { SkillSourceKind } from '../../../../../shared/skills/discovery/skills'
import { filterSkills, type SkillsFilterState } from './skills-filter'
import { skillAgentOptions, type SkillAgentOption } from './skill-agent-filter'
import { sourceKindLabel } from '../presentation/skill-display-labels'
import { CapabilityFilterRow, CapabilitySearchRow } from './CapabilityFilterRows'
import type {
  DiscoveredSkill,
  SkillDiscoveryResult
} from '../../../../../shared/skills/discovery/skills'

const SOURCE_KINDS: SkillSourceKind[] = ['home', 'repo', 'bundled', 'plugin']

/** Prototype filter section for skills: search row plus AI-tool and source segmented rows. */
export function SkillsFilterSection({
  result,
  skills,
  filters,
  agentByRootPath,
  sourceLabels,
  totalCount,
  visibleCount,
  onFiltersChange
}: {
  result: SkillDiscoveryResult | null
  skills: readonly DiscoveredSkill[]
  filters: SkillsFilterState
  agentByRootPath: ReadonlyMap<string, string>
  sourceLabels: ReadonlyMap<string, string>
  totalCount: number | null
  visibleCount: number
  onFiltersChange: (next: SkillsFilterState) => void
}): React.JSX.Element {
  const t = useTranslate()
  const agentOptions: SkillAgentOption[] = useMemo(() => skillAgentOptions(result), [result])
  // Each chip counts its own facet with the other two held active, like the prototype's independent facets.
  const countFor = (override: Partial<SkillsFilterState>): number =>
    filterSkills(skills, { ...filters, ...override }, agentByRootPath, sourceLabels).length
  const filtered =
    filters.query.trim() !== '' || filters.sourceKind !== 'all' || filters.agent !== 'all'
  return (
    <section
      aria-label={t('auto.components.skills.filter.sectionLabel', 'Skill filters')}
      className="mb-5"
    >
      <CapabilitySearchRow
        query={filters.query}
        placeholder={t('auto.components.skills.SkillsPage.a68dee6a32', 'Search skills')}
        ariaLabel={t('auto.components.skills.SkillsPage.a68dee6a32', 'Search skills')}
        resultCount={visibleCount}
        totalCount={totalCount}
        filtered={filtered}
        clearLabel={t('auto.components.skills.SkillsPage.clearFilters', 'Clear filters')}
        onQueryChange={(query) => onFiltersChange({ ...filters, query })}
        onClear={() => onFiltersChange({ query: '', sourceKind: 'all', agent: 'all' })}
      />
      <div className="space-y-2">
        {agentOptions.length > 0 ? (
          <CapabilityFilterRow
            label={t('auto.components.skills.filter.aiTools', 'AI tools')}
            ariaLabel={t('auto.components.skills.filter.aiTools', 'AI tools')}
            value={filters.agent}
            onChange={(agent) => onFiltersChange({ ...filters, agent })}
            options={[
              {
                value: 'all',
                label: t('auto.components.skills.filter.allAgents', 'All agents'),
                count: countFor({ agent: 'all' })
              },
              ...agentOptions.map((option) => ({
                value: option.id,
                label: option.label,
                count: countFor({ agent: option.id })
              }))
            ]}
          />
        ) : null}
        <CapabilityFilterRow
          label={t('auto.components.skills.filter.sourceRow', 'Source')}
          ariaLabel={t('auto.components.skills.filter.sourceRow', 'Source')}
          value={filters.sourceKind}
          onChange={(sourceKind) =>
            onFiltersChange({
              ...filters,
              sourceKind: sourceKind as SkillsFilterState['sourceKind']
            })
          }
          options={[
            {
              value: 'all',
              label: t('auto.components.skills.SkillsPage.allSources', 'All'),
              count: countFor({ sourceKind: 'all' })
            },
            ...SOURCE_KINDS.map((kind) => ({
              value: kind as string,
              label: sourceKindLabel(kind, t),
              count: countFor({ sourceKind: kind })
            }))
          ]}
        />
      </div>
    </section>
  )
}
