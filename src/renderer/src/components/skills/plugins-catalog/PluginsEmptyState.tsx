import { Plug } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

export function PluginsEmptyState({
  scanned,
  hasPlugins,
  onClearFilters
}: {
  /** False when the owning host predates plugin scanning, so absence is not emptiness. */
  scanned: boolean
  hasPlugins: boolean
  onClearFilters: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center gap-2 px-2 py-14 text-center">
      <Plug className="size-7 text-muted-foreground" />
      {!scanned ? (
        <>
          <p className="text-sm font-semibold">
            {t('auto.components.skills.plugins.unsupportedTitle', 'Plugin scan unavailable')}
          </p>
          <p className="max-w-sm text-xs leading-5 text-muted-foreground">
            {t(
              'auto.components.skills.plugins.unsupportedCopy',
              'The host that owns these tools does not report plugin packages yet. Update it to see plugins here.'
            )}
          </p>
        </>
      ) : hasPlugins ? (
        <>
          <p className="text-sm font-semibold">
            {t('auto.components.skills.SkillsPage.6a62a0168c', 'No matches')}
          </p>
          <p className="max-w-sm text-xs leading-5 text-muted-foreground">
            {t(
              'auto.components.skills.plugins.noMatchesCopy',
              'No plugin matches the current search and filters.'
            )}
          </p>
          <Button variant="outline" size="sm" className="mt-1" onClick={onClearFilters}>
            {t('auto.components.skills.SkillsPage.clearFilters', 'Clear filters')}
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">
            {t('auto.components.skills.plugins.emptyTitle', 'No plugins found')}
          </p>
          <p className="max-w-sm text-xs leading-5 text-muted-foreground">
            {t(
              'auto.components.skills.plugins.emptyCopy',
              'None of the scanned AI tools have plugin packages installed.'
            )}
          </p>
        </>
      )}
    </div>
  )
}
