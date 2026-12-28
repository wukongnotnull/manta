import React from 'react'
import { ArrowsInSimple, ArrowsOutSimple } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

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
      <TooltipTrigger asChild>
        <Button
          variant={expanded ? 'muted-field-icon' : 'ghost-muted'}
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
            <ArrowsInSimple className="size-3.5" />
          ) : (
            <ArrowsOutSimple className="size-3.5" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
