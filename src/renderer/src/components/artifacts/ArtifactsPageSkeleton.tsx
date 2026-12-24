import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'

function SkeletonBar({ className }: { className?: string }): React.JSX.Element {
  return <div className={cn('animate-pulse rounded bg-muted/60', className)} />
}

const CARD_SKELETONS = [
  { id: 'card-1', name: 'w-36', detail: 'w-28' },
  { id: 'card-2', name: 'w-28', detail: 'w-36' },
  { id: 'card-3', name: 'w-44', detail: 'w-24' },
  { id: 'card-4', name: 'w-32', detail: 'w-32' },
  { id: 'card-5', name: 'w-40', detail: 'w-28' },
  { id: 'card-6', name: 'w-24', detail: 'w-36' }
] as const

export function ArtifactsPageSkeleton(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 @min-[36rem]/rail-page:grid-cols-2 @min-[62rem]/rail-page:grid-cols-3"
      role="status"
      aria-busy="true"
      aria-label={t('auto.components.artifacts.ArtifactsPageSkeleton.loading', 'Loading artifacts')}
    >
      {CARD_SKELETONS.map((card) => (
        <div key={card.id} className="rounded-xl border border-border/70 bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <SkeletonBar className={cn('h-3.5', card.name)} />
            <SkeletonBar className="h-2.5 w-14" />
          </div>
          <SkeletonBar className={cn('h-3', card.detail)} />
        </div>
      ))}
    </div>
  )
}
