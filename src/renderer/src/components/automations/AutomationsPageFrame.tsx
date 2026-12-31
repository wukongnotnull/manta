import { DevelopmentPageBadge } from '@/components/rail-page/DevelopmentPageBadge'
import React, { createContext, useContext, useRef } from 'react'
import { PageBackButton } from '../ui/page-back-button'
import { cn } from '@/lib/class-names'
import { RailPageBody } from '@/components/rail-page/RailPage'
import { useIsNarrowerThan } from '@/components/rail-page/use-is-narrower-than'
import { RailPageBand } from '@/components/rail-page/RailPageHeader'

// One centered measure for every Automations page, the prototype's single-column language.
export const AUTOMATIONS_MEASURE_CLASS = 'mx-auto w-full max-w-[760px] px-4'

/** Page-wide notices (an owner conflict) that every sub-page shows above its content. */
export const AutomationsPageNoticeContext = createContext<React.ReactNode>(null)

// Below this header width, secondary header actions fold into the overflow menu.
export const COMPACT_HEADER_WIDTH_PX = 576

export function AutomationsPageFrame({
  nav,
  actions,
  notice,
  bodyScroll = 'page',
  compactBelowPx = COMPACT_HEADER_WIDTH_PX,
  children
}: {
  nav: React.ReactNode
  /** Rendered at the header's trailing edge; `compact` asks for a folded set. */
  actions?: (layout: { compact: boolean }) => React.ReactNode
  /** Page-level notices that sit above the content, inside the shared column. */
  notice?: React.ReactNode
  /** 'page' scrolls the whole body; 'content' lets a list inside own its scrolling. */
  bodyScroll?: 'page' | 'content'
  /** Header width under which `actions` fold; wider for a longer set of actions. */
  compactBelowPx?: number
  children: React.ReactNode
}): React.JSX.Element {
  const headerRef = useRef<HTMLDivElement>(null)
  const compact = useIsNarrowerThan(headerRef, compactBelowPx)
  const pageNotice = useContext(AutomationsPageNoticeContext)
  return (
    <>
      <RailPageBand>
        <div ref={headerRef} className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center">
            {nav}
            <DevelopmentPageBadge view="automations" />
          </div>
          {actions ? (
            <div className="flex shrink-0 items-center gap-2">{actions({ compact })}</div>
          ) : null}
        </div>
      </RailPageBand>
      {bodyScroll === 'page' ? (
        <div className="scrollbar-sleek min-h-0 flex-1 overflow-auto">
          <div className={cn(AUTOMATIONS_MEASURE_CLASS, 'pb-10')}>
            {pageNotice}
            {notice}
            {children}
          </div>
        </div>
      ) : (
        <RailPageBody className={cn(AUTOMATIONS_MEASURE_CLASS, 'pb-4')}>
          {pageNotice}
          {notice}
          {children}
        </RailPageBody>
      )}
    </>
  )
}

export type AutomationPageBack = React.ComponentProps<typeof PageBackButton>

/** The page's heading; focused when the page opens so screen readers announce where they are. */
export function AutomationsPageTitle({
  back,
  children,
  title,
  className
}: {
  children: React.ReactNode
  back?: AutomationPageBack
  /** Full text when the heading truncates. */
  title?: string
  className?: string
}): React.JSX.Element {
  const heading = (
    <h2
      tabIndex={-1}
      data-automations-page-title=""
      title={title}
      className={cn(
        'min-w-0 truncate text-xl font-semibold tracking-tight outline-none',
        className
      )}
    >
      {children}
    </h2>
  )
  return back ? (
    <div className="flex min-w-0 items-center gap-2">
      <PageBackButton {...back} />
      {heading}
    </div>
  ) : (
    heading
  )
}
