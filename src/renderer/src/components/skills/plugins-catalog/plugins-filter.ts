import type { DiscoveredPlugin } from '../../../../../shared/skills/discovery/plugins'
import { pluginMatchesScope, type PluginScopeFilter } from './plugin-scope'
import type { PluginCapabilityGroup } from './plugin-grouping'

export type PluginsFilterState = {
  query: string
  /** Owning agent id or 'all'. */
  tool: string
  scope: PluginScopeFilter
}

export const NO_PLUGIN_FILTERS: PluginsFilterState = { query: '', tool: 'all', scope: 'all' }

function recordMatchesQuery(
  group: PluginCapabilityGroup,
  record: DiscoveredPlugin,
  query: string
): boolean {
  if (!query) {
    return true
  }
  const haystack = [
    group.name,
    record.key,
    group.description ?? '',
    record.projectPath ?? '',
    record.owner,
    record.marketplace ?? '',
    ...record.contributions.map((contribution) => contribution.name)
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

export function recordMatches(
  group: PluginCapabilityGroup,
  record: DiscoveredPlugin,
  filters: PluginsFilterState
): boolean {
  if (filters.tool !== 'all' && record.owner !== filters.tool) {
    return false
  }
  if (!pluginMatchesScope(record, filters.scope)) {
    return false
  }
  return recordMatchesQuery(group, record, filters.query.trim().toLowerCase())
}

/** Groups carrying only their matching records; empty groups drop out, exactly the prototype's select(). */
export function filterPluginGroups(
  groups: readonly PluginCapabilityGroup[],
  filters: PluginsFilterState
): PluginCapabilityGroup[] {
  const visible: PluginCapabilityGroup[] = []
  for (const group of groups) {
    const records = group.records.filter((record) => recordMatches(group, record, filters))
    if (records.length > 0) {
      visible.push({ ...group, records })
    }
  }
  return visible
}

/** Counts reflect the other two active filters, like the prototype's independent facets. */
export function countPluginsFor(
  groups: readonly PluginCapabilityGroup[],
  filters: PluginsFilterState,
  override: Partial<PluginsFilterState>
): number {
  return filterPluginGroups(groups, { ...filters, ...override }).length
}
