import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { PluginListGroup } from './PluginListGroup'
import type { PluginListEntry } from './plugin-list-entries'
import {
  CatalogCard,
  PluginCardSkeletons,
  CatalogNotice,
  type CatalogCardHandlers
} from '../catalog/PluginCatalogGroups'
import type { PluginCatalogFilter } from './PluginCatalogLayout'

export function PluginInstalledSection({
  loading,
  error,
  entries,
  totalInstalled,
  filter,
  cardHandlers,
  onRetry
}: {
  loading: boolean
  error: string | null
  entries: readonly PluginListEntry[]
  totalInstalled: number
  filter: PluginCatalogFilter
  cardHandlers: CatalogCardHandlers
  onRetry: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const title =
    filter === 'updates'
      ? t('auto.components.settings.PluginManager.updatesTitle', 'Updates')
      : t('auto.components.settings.PluginManager.installed', 'Installed')
  if (loading) {
    return (
      <PluginListGroup layout="compact" title={title} showHeading={false}>
        <PluginCardSkeletons />
      </PluginListGroup>
    )
  }
  if (error) {
    return (
      <PluginListGroup
        layout="compact"
        title={title}
        showHeading={false}
        notice={
          <CatalogNotice
            tone="error"
            title={t(
              'auto.components.settings.PluginManager.installedFailedTitle',
              'Couldn’t read your installed plugins.'
            )}
            body={error}
            actions={
              <Button variant="ghost" size="xs" onClick={onRetry}>
                {t('auto.components.settings.PluginManager.retry', 'Retry')}
              </Button>
            }
          />
        }
      />
    )
  }
  return (
    <PluginListGroup
      layout="compact"
      group="installed"
      title={title}
      detail={<span className="tabular-nums">{entries.length}</span>}
      notice={
        entries.length === 0 ? (
          <p className="pb-1 text-xs text-muted-foreground">
            {totalInstalled === 0
              ? t(
                  'auto.components.settings.PluginManager.noneInstalledTitle',
                  'No plugins installed'
                )
              : t(
                  'auto.components.plugins.PluginManager.noInstalledMatches',
                  'No installed plugins match the current type, source or search.'
                )}
          </p>
        ) : null
      }
    >
      {entries.map((entry) => (
        <CatalogCard key={entry.pluginKey} entry={entry} handlers={cardHandlers} />
      ))}
    </PluginListGroup>
  )
}
