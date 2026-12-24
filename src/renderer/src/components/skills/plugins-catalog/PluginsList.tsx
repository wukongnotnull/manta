import { useMemo, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { isProjectScope, projectNameOfPath, type PluginScopeFilter } from './plugin-scope'
import type { PluginCapabilityGroup } from './plugin-grouping'
import { PluginRow } from './PluginRow'
import { PluginDetailDialog } from './PluginDetailDialog'

type PluginRowSection = { id: string; title: string | null; rows: PluginCapabilityGroup[] }

/** Sections follow the scope filter: project scopes fan rows out per project they install into. */
export function sectionPluginGroups(
  groups: readonly PluginCapabilityGroup[],
  scope: PluginScopeFilter,
  unknownProjectLabel: string
): PluginRowSection[] {
  if (!isProjectScope(scope)) {
    return groups.length ? [{ id: 'all', title: null, rows: [...groups] }] : []
  }
  const sections = new Map<string, PluginCapabilityGroup[]>()
  for (const group of groups) {
    const projectKeys = [
      ...new Set(group.records.map((record) => record.projectPath ?? unknownProjectLabel))
    ]
    for (const key of projectKeys) {
      const rows = sections.get(key) ?? []
      rows.push({
        ...group,
        records: group.records.filter(
          (record) => (record.projectPath ?? unknownProjectLabel) === key
        )
      })
      sections.set(key, rows)
    }
  }
  return [...sections.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, rows]) => ({
      id: key,
      title: key.includes('/') || key.includes('\\') ? projectNameOfPath(key) : key,
      rows
    }))
}

export function PluginsList({
  groups,
  scope
}: {
  groups: readonly PluginCapabilityGroup[]
  scope: PluginScopeFilter
}): React.JSX.Element {
  const t = useTranslate()
  const [detailGroup, setDetailGroup] = useState<PluginCapabilityGroup | null>(null)
  const sections = useMemo(
    () =>
      sectionPluginGroups(
        groups,
        scope,
        t('auto.components.skills.plugins.unknownProject', 'Unknown project')
      ),
    [groups, scope, t]
  )
  return (
    <>
      {sections.map((section) => (
        <section key={section.id} className="mb-5">
          {section.title !== null ? (
            <h2 className="text-[14px] font-medium break-all text-foreground">
              {section.title}{' '}
              <span className="tabular-nums text-muted-foreground">{section.rows.length}</span>
            </h2>
          ) : null}
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {section.rows.map((group) => (
              <PluginRow key={group.id} group={group} onOpenDetail={() => setDetailGroup(group)} />
            ))}
          </div>
        </section>
      ))}
      <PluginDetailDialog group={detailGroup} onClose={() => setDetailGroup(null)} />
    </>
  )
}
