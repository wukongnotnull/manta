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
      <RailPageScroll className="scrollbar-sleek min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[1000px] flex-col px-8 pt-2 pb-8 @max-[40rem]/rail-page:px-4">
          <div className="mb-8 flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="m-0 font-prose text-[26px] font-medium tracking-tight text-foreground">
                {title}
              </h1>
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
