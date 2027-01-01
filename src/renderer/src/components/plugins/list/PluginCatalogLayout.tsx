import { useRef } from 'react'
import { MagnifyingGlass as Search, X } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { Input } from '../../ui/input'
import { scrollingAncestor } from '../catalog/use-plugin-browse-list'

export type PluginCatalogFilter = 'all' | 'installed' | 'available' | 'updates'

type PluginCatalogLayoutProps = {
  search: string
  onSearchChange: (search: string) => void
  /** "125 / 1,129" style result tally; null while counts are loading. */
  resultText: string | null
  /** Any narrowing is on, so clearing is offered. */
  narrowed: boolean
  onClearFilters: () => void
  /** The labeled segmented rows: source, kind, install state. */
  filterRows?: React.ReactNode
  /** Small utilities at the search row's end, e.g. refresh and Update all. */
  tools?: React.ReactNode
  /** The primary way to add a plugin, after the prototype's strong Add button. */
  addAction?: React.ReactNode
  children: React.ReactNode
}

// The filter rows and search field can wrap independently as the pane narrows.
function trackToolbarHeight(toolbar: HTMLDivElement | null): (() => void) | undefined {
  const scroller = toolbar && scrollingAncestor(toolbar)
  if (!toolbar || !scroller) {
    return
  }
  const previous = scroller.style.scrollPaddingTop
  const measure = (): void => {
    scroller.style.scrollPaddingTop = `${toolbar.offsetHeight}px`
  }
  const observer = new ResizeObserver(measure)
  observer.observe(toolbar)
  measure()
  return () => {
    observer.disconnect()
    scroller.style.scrollPaddingTop = previous
  }
}

/** Search, result tally, the ways to add or refresh, and the narrowing rows above the plugin list. */
export function PluginCatalogLayout({
  search,
  onSearchChange,
  resultText,
  narrowed,
  onClearFilters,
  filterRows,
  tools,
  addAction,
  children
}: PluginCatalogLayoutProps): React.JSX.Element {
  const t = useTranslate()
  const catalog = useRef<HTMLElement>(null)
  return (
    <section
      ref={catalog}
      aria-label={t('auto.components.pluginCatalog.PluginCatalogLayout.title', 'Plugins')}
      className="@container/plugin-list space-y-4 [[data-settings-section]_&]:-mt-3"
    >
      <div ref={trackToolbarHeight} className="sticky top-0 z-20 mb-1 space-y-3 bg-background py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 grow">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              inset="leadingIcon"
              adornment="trailing"
              aria-label={t(
                'auto.components.pluginCatalog.PluginCatalogLayout.searchLabel',
                'Search plugins'
              )}
              placeholder={t(
                'auto.components.pluginCatalog.PluginCatalogLayout.searchPlaceholderDetailed',
                'Search name, publisher, description or type'
              )}
              onChange={(event) => onSearchChange(event.target.value)}
            />
            {search ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="absolute top-1/2 right-1.5 -translate-y-1/2"
                aria-label={t(
                  'auto.components.pluginCatalog.PluginCatalogLayout.clearSearch',
                  'Clear search'
                )}
                onClick={() => onSearchChange('')}
              >
                <X />
              </Button>
            ) : null}
          </div>
          {resultText ? (
            <span className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">
              {resultText}
            </span>
          ) : null}
          {narrowed ? (
            <Button variant="ghost" size="xs" onClick={onClearFilters}>
              {t('auto.components.pluginCatalog.PluginCatalogLayout.clearFilters', 'Clear filters')}
            </Button>
          ) : null}
          {tools ? <div className="flex items-center gap-1">{tools}</div> : null}
          {addAction ? <div className="flex items-center gap-1">{addAction}</div> : null}
        </div>
        {filterRows}
      </div>

      {children}
    </section>
  )
}
