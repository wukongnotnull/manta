import {
  RAIL_PAGE_LIST_WIDTH,
  RailPageTitle,
  RailPageTitleBar
} from '@/components/rail-page/RailPageTitle'
import { DevelopmentPageBadge } from '@/components/rail-page/DevelopmentPageBadge'
import { RailPageBody, RailPageScroll } from '@/components/rail-page/RailPage'

export function ArtifactsPageScaffold({
  title,
  actions,
  children
}: {
  title: string
  actions?: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <RailPageBody>
      <RailPageTitleBar />
      <RailPageScroll className="scrollbar-sleek min-h-0 flex-1 overflow-auto">
        <div className={`${RAIL_PAGE_LIST_WIDTH} flex min-h-full flex-col pt-2 pb-8`}>
          <div className="mb-8 flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <RailPageTitle>{title}</RailPageTitle>
              <DevelopmentPageBadge view="artifacts" />
            </div>
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
          </div>
          {children}
        </div>
      </RailPageScroll>
    </RailPageBody>
  )
}
