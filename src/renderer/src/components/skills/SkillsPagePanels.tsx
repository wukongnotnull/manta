import { ShareNetwork as Share2, Trash as Trash2 } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { RailPageRefreshButton } from '@/components/rail-page/RailPageHeader'
import { SkillsSelectionHeader } from './catalog/SkillsSelectionHeader'
import { CapabilitySearchRow } from './catalog/CapabilityFilterRows'
import { SkillSharedLinksView } from './sharing/SkillSharedLinksView'
import { skillDeleteActionLabel } from './deletion/skill-delete-copy'
import { shareSelectionActionLabel } from './presentation/skill-display-labels'
import { PluginsFilterSection } from './plugins-catalog/PluginsFilterSection'
import { PluginsList } from './plugins-catalog/PluginsList'
import { PluginsEmptyState } from './plugins-catalog/PluginsEmptyState'
import { NO_PLUGIN_FILTERS, type PluginsFilterState } from './plugins-catalog/plugins-filter'
import type { PluginCapabilityGroup } from './plugins-catalog/plugin-grouping'
import type { useOwnedSkillShares } from './sharing/use-owned-skill-shares'

export function SkillsPageSelectionHeader(props: {
  deleting: boolean
  refreshing: boolean
  running: boolean
  selectedCount: number
  eligibleCount: number
  onRefresh: () => void
  onSelectAll: () => void
  onClear: () => void
  onCancel: () => void
  onSubmit: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const { deleting } = props
  return (
    <SkillsSelectionHeader
      refresh={
        <RailPageRefreshButton
          label={t('auto.components.skills.SkillsPage.cb142070b4', 'Refresh')}
          busy={props.refreshing}
          onRefresh={props.onRefresh}
        />
      }
      title={
        deleting
          ? t('auto.components.skills.SkillsSelectionHeader.deleteTitle', 'Select skills to delete')
          : t('auto.components.skills.SkillsSelectionHeader.title', 'Select skills to share')
      }
      icon={
        deleting ? (
          <Trash2 className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <Share2 className="size-4 shrink-0 text-muted-foreground" />
        )
      }
      actionIcon={deleting ? <Trash2 className="size-3.5" /> : <Share2 className="size-3.5" />}
      actionLabel={
        deleting
          ? skillDeleteActionLabel(props.selectedCount, t)
          : shareSelectionActionLabel(props.selectedCount, t)
      }
      destructive={deleting}
      busy={deleting && props.running}
      selectedCount={props.selectedCount}
      eligibleCount={props.eligibleCount}
      onSelectAll={props.onSelectAll}
      onClear={props.onClear}
      onCancel={props.onCancel}
      onSubmit={props.onSubmit}
    />
  )
}

export function SkillsPluginsPanel(props: {
  groups: PluginCapabilityGroup[]
  visibleGroups: PluginCapabilityGroup[]
  scanned: boolean
  filters: PluginsFilterState
  onFiltersChange: (filters: PluginsFilterState) => void
}): React.JSX.Element {
  return (
    <>
      <PluginsFilterSection
        groups={props.groups}
        filters={props.filters}
        totalCount={props.scanned ? props.groups.length : null}
        visibleCount={props.visibleGroups.length}
        onFiltersChange={props.onFiltersChange}
      />
      {props.visibleGroups.length > 0 ? (
        <PluginsList groups={props.visibleGroups} scope={props.filters.scope} />
      ) : (
        <PluginsEmptyState
          scanned={props.scanned}
          hasPlugins={props.groups.length > 0}
          onClearFilters={() => props.onFiltersChange(NO_PLUGIN_FILTERS)}
        />
      )}
    </>
  )
}

export function SkillsSharedLinksPanel(props: {
  query: string
  shares: ReturnType<typeof useOwnedSkillShares>
  onQueryChange: (query: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <CapabilitySearchRow
        query={props.query}
        placeholder={t('auto.components.skills.SkillsPage.searchLinks', 'Search links')}
        ariaLabel={t('auto.components.skills.SkillsPage.searchLinks', 'Search links')}
        resultCount={props.shares.shares.length}
        totalCount={null}
        filtered={props.query.trim() !== ''}
        clearLabel={t('auto.components.skills.SkillsPage.clearFilters', 'Clear filters')}
        onQueryChange={props.onQueryChange}
        onClear={() => props.onQueryChange('')}
      />
      <SkillSharedLinksView query={props.query} shares={props.shares} />
    </>
  )
}
