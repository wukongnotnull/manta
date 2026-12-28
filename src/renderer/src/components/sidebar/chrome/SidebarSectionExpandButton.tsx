import React from 'react'
import { ArrowsInSimple, ArrowsOutSimple } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { SIDEBAR_HEADER_FOLD_REVEAL_CLASS } from '../sidebar-header-reveal'

export function SidebarSectionExpandButton({
  expanded,
  onToggle,
  label,
  dataAttribute,
  preserveWorkspaceBoardOpen = false
}: {
  expanded: boolean
  onToggle: () => void
  label: string
  dataAttribute: 'sessions' | 'bots'
  preserveWorkspaceBoardOpen?: boolean
}): React.JSX.Element {
  return (
    <Tooltip>
      <span
        className={cn(
          'relative flex w-6 shrink-0 text-muted-foreground/80 transition-opacity duration-200 ease-out motion-reduce:transition-none can-hover:group-hover/sidebar-header:duration-300',
          !expanded && SIDEBAR_HEADER_FOLD_REVEAL_CLASS
        )}
      >
        <TooltipTrigger asChild>
          <Button
            variant={expanded ? 'muted-field-icon' : 'ghost'}
            size="icon-xs"
            type="button"
            aria-label={label}
            aria-pressed={expanded}
            data-sessions-expand-button={dataAttribute === 'sessions' ? '' : undefined}
            data-bots-expand-button={dataAttribute === 'bots' ? '' : undefined}
            data-workspace-board-preserve-open={preserveWorkspaceBoardOpen ? '' : undefined}
            onClick={onToggle}
          >
            {expanded ? (
              <ArrowsInSimple className="size-3" />
            ) : (
              <ArrowsOutSimple className="size-3" />
            )}
          </Button>
        </TooltipTrigger>
      </span>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
