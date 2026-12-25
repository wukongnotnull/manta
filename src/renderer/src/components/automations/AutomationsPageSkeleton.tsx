import React from 'react'
import { RailPageBody, RailPageNotice, RailPageScroll } from '@/components/rail-page/RailPage'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { AUTOMATIONS_MEASURE_CLASS } from './AutomationsPageFrame'

function SkeletonBar({ className }: { className?: string }): React.JSX.Element {
  return <div className={cn('animate-pulse rounded bg-muted/60', className)} />
}

const CARD_SKELETONS = [
  { id: 'row-1', nameWidth: 'w-32', descriptionWidth: 'w-56', pillWidth: 'w-16' },
  { id: 'row-2', nameWidth: 'w-40', descriptionWidth: 'w-48', pillWidth: 'w-14' },
  { id: 'row-3', nameWidth: 'w-28', descriptionWidth: 'w-64', pillWidth: null },
  { id: 'row-4', nameWidth: 'w-36', descriptionWidth: 'w-52', pillWidth: 'w-20' },
  { id: 'row-5', nameWidth: 'w-44', descriptionWidth: 'w-44', pillWidth: 'w-16' }
] as const

function SkeletonCard({
  nameWidth,
  descriptionWidth,
  pillWidth
}: {
  nameWidth: string
  descriptionWidth: string
  pillWidth: string | null
}): React.JSX.Element {
  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-[10px] border border-border bg-card px-3.5 py-3">
      <SkeletonBar className="size-[34px] shrink-0 rounded-[9px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <SkeletonBar className={cn('h-3', nameWidth)} />
        <SkeletonBar className={cn('h-2.5', descriptionWidth)} />
      </div>
      {pillWidth ? <SkeletonBar className={cn('h-[18px] rounded-full', pillWidth)} /> : null}
      <SkeletonBar className="h-6 w-11 shrink-0 rounded-full" />
    </div>
  )
}

export function AutomationsPageSkeleton({
  header,
  tabs,
  notice
}: {
  header?: React.ReactNode
  tabs: React.ReactNode
  notice: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      {header}
      <RailPageNotice>{notice}</RailPageNotice>
      <RailPageBody>
        <div
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          aria-busy="true"
          aria-label={t(
            'auto.components.automations.AutomationsPageSkeleton.55527b7bcf',
            'Loading automations'
          )}
        >
          <RailPageScroll
            className="scrollbar-sleek min-h-0 flex-1 overflow-auto"
            data-contextual-fix-target="automations-list"
          >
            <div className={cn(AUTOMATIONS_MEASURE_CLASS, 'pb-6 pt-4')}>
              <header className="pt-1">
                <SkeletonBar className="h-6 w-36" />
                <SkeletonBar className="mt-2 h-3 w-80 max-w-full" />
              </header>
              <div className="mt-3 flex h-9 items-stretch border-b border-border/0">{tabs}</div>
              <div className="flex items-center gap-2 pt-2.5">
                <SkeletonBar className="h-7 w-20 rounded-md" />
                <SkeletonBar className="h-7 w-40 rounded-md" />
              </div>
              {CARD_SKELETONS.map((row) => (
                <SkeletonCard
                  key={row.id}
                  nameWidth={row.nameWidth}
                  descriptionWidth={row.descriptionWidth}
                  pillWidth={row.pillWidth}
                />
              ))}
            </div>
          </RailPageScroll>
        </div>
      </RailPageBody>
    </>
  )
}
