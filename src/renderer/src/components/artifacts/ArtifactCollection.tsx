import { useMemo } from 'react'
import { Spinner as Loader2 } from '@phosphor-icons/react'
import type { ArtifactListItem } from '../../../../shared/artifacts/artifacts'
import { Button } from '@/components/ui/button'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ArtifactCard } from './ArtifactCard'
import { filterArtifactsBySearchQuery } from './artifact-list-search'
import { DEFAULT_ARTIFACT_LIST_SORT, sortArtifactList } from './artifact-list-view'
import type { ArtifactListLayout } from './ArtifactsPageControls'

export function ArtifactCollection({
  artifacts,
  query,
  layout,
  onQueryChange,
  deleteBusy,
  deletingSlugs,
  selectedSlug,
  selectArtifact,
  deleteArtifacts,
  hasMore,
  loadingMore,
  loadMore,
  notice
}: {
  artifacts: readonly ArtifactListItem[]
  query: string
  layout: ArtifactListLayout
  onQueryChange: (query: string) => void
  /** A delete is running: Delete is disabled everywhere until it settles, one operation at a time. */
  deleteBusy: boolean
  /** Cards the running delete has not finished yet. */
  deletingSlugs: ReadonlySet<string>
  selectedSlug: string | null
  selectArtifact: (slug: string) => void
  deleteArtifacts: (items: readonly ArtifactListItem[]) => Promise<boolean>
  hasMore: boolean
  loadingMore: boolean
  loadMore: () => void
  /** The page's notice band (load error), drawn above the cards. */
  notice?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const sorted = useMemo(
    () => sortArtifactList(artifacts, DEFAULT_ARTIFACT_LIST_SORT, intlLocale, t),
    [artifacts, intlLocale, t]
  )
  const matches = useMemo(() => filterArtifactsBySearchQuery(sorted, query), [sorted, query])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {notice}
      {matches.length > 0 ? (
        <div
          data-layout={layout}
          className={cn(
            layout === 'grid'
              ? 'grid grid-cols-1 gap-4 @min-[36rem]/rail-page:grid-cols-2 @min-[62rem]/rail-page:grid-cols-3'
              : 'flex flex-col gap-2.5'
          )}
        >
          {matches.map((item) => (
            <ArtifactCard
              key={item.artifact.slug}
              item={item}
              deleting={deletingSlugs.has(item.artifact.slug)}
              deleteDisabled={deleteBusy}
              selected={selectedSlug === item.artifact.slug}
              onOpen={selectArtifact}
              onDelete={(target) => void deleteArtifacts([target])}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 px-3 py-16 text-sm text-muted-foreground">
          <p>
            {t(
              'auto.components.artifacts.ArtifactCollection.noMatchingArtifacts',
              'No matching artifacts'
            )}
          </p>
          {query.trim() !== '' ? (
            <Button
              type="button"
              variant="link-muted"
              size="inlineText"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onQueryChange('')}
            >
              {t('auto.components.artifacts.ArtifactCollection.clearSearch', 'Clear search')}
            </Button>
          ) : null}
        </div>
      )}
      {hasMore ? (
        <div className="flex justify-center pt-4">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={loadingMore}
            onClick={loadMore}
          >
            {loadingMore ? <Loader2 className="animate-spin" /> : null}
            {t('auto.components.artifacts.ArtifactCollection.loadMore', 'Load more')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
