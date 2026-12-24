import type { DiscoveredPlugin } from '../../../../../shared/skills/discovery/plugins'

/** One capability row: same-named plugin installs merged across tools, like the prototype's records. */
export type PluginCapabilityGroup = {
  id: string
  name: string
  description: string | null
  records: DiscoveredPlugin[]
}

export function groupPluginsByName(plugins: readonly DiscoveredPlugin[]): PluginCapabilityGroup[] {
  const groups = new Map<string, PluginCapabilityGroup>()
  for (const plugin of plugins) {
    const groupId = plugin.name.trim().toLowerCase()
    const existing = groups.get(groupId)
    if (existing) {
      existing.records.push(plugin)
      // A later record can know what an earlier one missed; prefer filled fields.
      if (!existing.description && plugin.description) {
        existing.description = plugin.description
      }
    } else {
      groups.set(groupId, {
        id: groupId,
        name: plugin.name,
        description: plugin.description,
        records: [plugin]
      })
    }
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name))
}
