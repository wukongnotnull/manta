import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { LayoutGrid, List, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RailPageRefreshButton } from '@/components/rail-page/RailPageHeader'
import { useRailPageRoot } from '@/components/rail-page/RailPage'
import { useRailPageSearchShortcut } from '@/components/rail-page/rail-page-search-shortcut'
import { useTranslate } from '@/i18n/use-translate'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'

export type ArtifactListLayout = 'grid' | 'list'

export function ArtifactsPageControls({
  query,
  layout,
  refreshing,
  onQueryChange,
  onLayoutChange,
  onRefresh
}: {
  query: string
  layout: ArtifactListLayout
  refreshing: boolean
  onQueryChange: (query: string) => void
  onLayoutChange: (layout: ArtifactListLayout) => void
  onRefresh: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const rootRef = useRailPageRoot()
  const fallbackRootRef = useRef<HTMLElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selectOnOpen = useRef(false)
  const [searchOpen, setSearchOpen] = useState(query !== '')
  const openForShortcut = useCallback(() => {
    selectOnOpen.current = true
    setSearchOpen(true)
  }, [])
  useRailPageSearchShortcut({
    rootRef: rootRef ?? fallbackRootRef,
    inputRef,
    triggerRef,
    openForShortcut,
    enabled: true
  })

  useLayoutEffect(() => {
    if (!searchOpen) {
      return
    }
    inputRef.current?.focus({ preventScroll: true })
    if (selectOnOpen.current) {
      inputRef.current?.select()
      selectOnOpen.current = false
    }
  }, [searchOpen])

  const layoutLabel =
    layout === 'grid'
      ? t('auto.components.artifacts.ArtifactsPageControls.listView', 'List view')
      : t('auto.components.artifacts.ArtifactsPageControls.gridView', 'Grid view')

  return (
    <>
      {searchOpen ? (
        <Input
          ref={inputRef}
          type="text"
          value={query}
          aria-label={t(
            'auto.components.artifacts.ArtifactListSearchField.label',
            'Search artifacts'
          )}
          placeholder={t(
            'auto.components.artifacts.ArtifactsPageControls.searchPlaceholder',
            'Search artifacts…'
          )}
          data-escape-clears-value={query !== '' ? 'true' : undefined}
          className="h-8 w-[min(200px,42vw)] rounded-lg px-3 text-xs shadow-none md:text-xs"
          onChange={(event) => onQueryChange(event.target.value)}
          onBlur={() => {
            if (query === '') {
              setSearchOpen(false)
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || isImeOwnedKeyboardEvent(event)) {
              return
            }
            event.preventDefault()
            if (query !== '') {
              onQueryChange('')
            } else {
              setSearchOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
            }
          }}
        />
      ) : (
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t(
            'auto.components.artifacts.ArtifactsPageControls.searchArtifacts',
            'Search your artifacts'
          )}
          title={t(
            'auto.components.artifacts.ArtifactsPageControls.searchArtifacts',
            'Search your artifacts'
          )}
          onClick={() => setSearchOpen(true)}
        >
          <Search className="size-3.5" />
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={layoutLabel}
        title={layoutLabel}
        onClick={() => onLayoutChange(layout === 'grid' ? 'list' : 'grid')}
      >
        {layout === 'grid' ? <List className="size-3.5" /> : <LayoutGrid className="size-3.5" />}
      </Button>
      <RailPageRefreshButton
        label={t('auto.components.artifacts.ArtifactsPage.refresh', 'Refresh')}
        busy={refreshing}
        onRefresh={onRefresh}
      />
    </>
  )
}
