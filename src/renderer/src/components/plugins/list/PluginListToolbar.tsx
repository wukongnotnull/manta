import { ArrowClockwise as RefreshCw } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../ui/tooltip'

/** Small utilities at the search row's end: Update all when updates wait, and a catalog refresh. */
export function PluginListUtilities({
  updateCount,
  onUpdateAll,
  refreshBusy,
  onRefresh
}: {
  /** Pending updates; 0 hides Update all. */
  updateCount: number
  onUpdateAll: () => void
  refreshBusy: boolean
  onRefresh: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const refreshLabel = t('auto.components.settings.PluginManager.refreshLabel', 'Refresh catalogs')
  return (
    <>
      {updateCount > 0 ? (
        <Button variant="outline" size="xs" onClick={onUpdateAll}>
          {t('auto.components.settings.PluginManager.updateAll', 'Update all…')}
        </Button>
      ) : null}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={refreshBusy}
            aria-label={refreshLabel}
            onClick={onRefresh}
          >
            <RefreshCw className={refreshBusy ? 'animate-spin' : undefined} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {refreshLabel}
        </TooltipContent>
      </Tooltip>
    </>
  )
}
