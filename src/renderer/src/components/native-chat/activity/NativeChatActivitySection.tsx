import { CaretDown, CaretRight as ChevronRight, DotsSixVertical } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'

export const ACTIVITY_SECTIONS = ['environment', 'outputs', 'changes'] as const
export type ActivitySectionKey = (typeof ACTIVITY_SECTIONS)[number]

export function NativeChatActivitySection({
  section,
  name,
  expanded,
  separated,
  onToggle,
  onMove,
  onDragStart,
  children
}: {
  section: ActivitySectionKey
  name: string
  expanded: boolean
  separated: boolean
  onToggle: () => void
  onMove: (delta: number) => void
  onDragStart: (event: React.PointerEvent<HTMLButtonElement>) => void
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section
      aria-label={name}
      data-activity-section={section}
      className={cn(
        'group/activity-section flex flex-col gap-2 pt-2 first:pt-0',
        separated && 'border-t border-chat-composer-border pt-3'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="panel-section"
          size="xs-compact"
          aria-expanded={expanded}
          aria-label={name}
          onClick={onToggle}
          className="-ml-1.5 min-w-0 justify-start"
        >
          <span>{name}</span>
          {expanded ? (
            <CaretDown className="size-2.5 text-chat-hint" />
          ) : (
            <ChevronRight className="size-2.5 text-chat-hint" />
          )}
        </Button>
        <span className="opacity-0 transition-opacity group-hover/activity-section:opacity-100 group-focus-within/activity-section:opacity-100">
          <Button
            type="button"
            variant="panel-section"
            size="icon-xxs"
            aria-label={t('components.native-chat.activity.reorderSection', 'Reorder {{section}}', {
              section: name
            })}
            title={t(
              'components.native-chat.queuedMessages.reorderHint',
              'Drag to reorder, or use the Up and Down arrow keys.'
            )}
            onPointerDown={onDragStart}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault()
                onMove(event.key === 'ArrowUp' ? -1 : 1)
              }
            }}
            className="cursor-grab touch-none"
          >
            <DotsSixVertical className="size-3" />
          </Button>
        </span>
      </div>
      {expanded ? children : null}
    </section>
  )
}
