import { useState } from 'react'
import type { ArtifactListItem } from '../../../../shared/artifacts/artifacts'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { RailPage } from '@/components/rail-page/RailPage'
import { ArtifactCollection } from './ArtifactCollection'
import { ArtifactsPageControls, type ArtifactListLayout } from './ArtifactsPageControls'
import { ArtifactsPageScaffold } from './ArtifactsPageScaffold'

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

function artifact(
  slug: string,
  title: string,
  type: 'text/html' | 'text/markdown',
  byteSize: number,
  updatedAgoMs: number,
  expiresInMs: number
): ArtifactListItem {
  const now = Date.now()
  return {
    shareUrl: `https://example.com/a/${slug}`,
    artifact: {
      version: 1,
      slug,
      title,
      originalFileName: null,
      sourceContentType: type,
      renderedContentType: 'text/html',
      createdAt: new Date(now - updatedAgoMs - DAY_MS).toISOString(),
      updatedAt: new Date(now - updatedAgoMs).toISOString(),
      expiresAt: new Date(now + expiresInMs).toISOString(),
      byteSize,
      deletedAt: null
    }
  }
}

const ARTIFACTS: readonly ArtifactListItem[] = [
  artifact('a1', 'Sample roadmap draft', 'text/markdown', 4_812, 2 * HOUR_MS, 29 * DAY_MS),
  artifact('a2', 'Example pricing page', 'text/html', 18_406, 5 * HOUR_MS, 4 * DAY_MS),
  artifact('a3', 'Demo onboarding checklist', 'text/markdown', 2_190, 2 * DAY_MS, 25 * DAY_MS),
  artifact('a4', 'Placeholder release notes', 'text/markdown', 7_604, 4 * DAY_MS, 6 * DAY_MS),
  artifact('a5', 'Mock dashboard report', 'text/html', 96_120, 12 * DAY_MS, 18 * DAY_MS),
  artifact('a6', 'Test agenda outline', 'text/markdown', 1_024, 40 * DAY_MS, -DAY_MS)
]

const NO_SLUGS: ReadonlySet<string> = new Set()
const BUSY_SLUGS: ReadonlySet<string> = new Set(['a2'])

function Scene({
  deleteBusy = false,
  initialLayout = 'grid',
  initialQuery = '',
  hasMore = false
}: {
  deleteBusy?: boolean
  initialLayout?: ArtifactListLayout
  initialQuery?: string
  hasMore?: boolean
}): React.JSX.Element {
  const [query, setQuery] = useState(initialQuery)
  const [layout, setLayout] = useState<ArtifactListLayout>(initialLayout)
  return (
    <div style={{ height: 560 }} className="flex">
      <RailPage as="main">
        <ArtifactsPageScaffold
          title="Artifacts"
          actions={
            <ArtifactsPageControls
              query={query}
              layout={layout}
              refreshing={false}
              onQueryChange={setQuery}
              onLayoutChange={setLayout}
              onRefresh={() => {}}
            />
          }
        >
          <ArtifactCollection
            artifacts={ARTIFACTS}
            query={query}
            layout={layout}
            onQueryChange={setQuery}
            deleteBusy={deleteBusy}
            deletingSlugs={deleteBusy ? BUSY_SLUGS : NO_SLUGS}
            selectedSlug={null}
            selectArtifact={() => {}}
            deleteArtifacts={async () => false}
            hasMore={hasMore}
            loadingMore={false}
            loadMore={() => {}}
          />
        </ArtifactsPageScaffold>
      </RailPage>
    </div>
  )
}

const settle = (ms = 250): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

export const wide = defineFixture({ width: 960, render: () => <Scene /> })

export const narrow = defineFixture({ width: 420, render: () => <Scene /> })

export const listLayout = defineFixture({
  width: 960,
  render: () => <Scene initialLayout="list" />
})

export const searchNoResults = defineFixture({
  width: 960,
  render: () => <Scene initialQuery="no such artifact" />
})

export const loadMore = defineFixture({
  width: 960,
  render: () => <Scene hasMore />
})

export const deleteBusy = defineFixture({
  width: 960,
  render: () => <Scene deleteBusy />
})

export const searchOpen = defineFixture({
  width: 960,
  render: () => <Scene />,
  interact: async (frame) => {
    frame.querySelector<HTMLButtonElement>('[aria-label="Search your artifacts"]')?.click()
    await settle()
  }
})

export const contextMenu = defineFixture({
  width: 960,
  render: () => <Scene />,
  interact: async (frame) => {
    frame.querySelector('[data-layout] button')?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 320,
        clientY: 180
      })
    )
    await settle()
  }
})
