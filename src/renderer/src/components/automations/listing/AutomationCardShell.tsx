import React from 'react'
import { cn } from '@/lib/class-names'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import {
  isPortaledRowMenuClick,
  isRowActivationKey
} from '@/lib/list-interaction/list-row-interaction'

/**
 * The prototype's automation card: icon box, name over a one-line description, then the
 * status pill, enablement switch and overflow menu at the trailing edge. Paused rows dim.
 */
export function AutomationCardShell({
  dataRowId,
  dataExternalId,
  selected,
  dimmed = false,
  ariaLabel,
  icon,
  title,
  titleSuffix,
  description,
  descriptionTitle,
  trailing,
  contextMenu,
  onSelect
}: {
  dataRowId?: string
  dataExternalId?: string
  selected: boolean
  /** Paused automations read as inactive: the whole card drops to 60% opacity. */
  dimmed?: boolean
  ariaLabel: string
  icon: React.ReactNode
  title: React.ReactNode
  /** Inline after the name (the wont-fire attention dot). */
  titleSuffix?: React.ReactNode
  description: React.ReactNode
  descriptionTitle?: string
  /** Pill, switch and menu, laid out right-to-left in order. */
  trailing: React.ReactNode
  contextMenu: React.ReactNode
  onSelect: () => void
}): React.JSX.Element {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- the card row nests interactive controls (switch, menu) that a real <button> cannot contain; role=button on the shell is required. */}
        <div
          role="button"
          tabIndex={0}
          data-automation-row-id={dataRowId}
          data-automation-external-id={dataExternalId}
          data-current={selected ? 'true' : undefined}
          aria-label={ariaLabel}
          onClick={(event) => {
            // React bubbles portaled menu clicks through this card; ignore them to avoid opening detail.
            if (isPortaledRowMenuClick(event)) {
              return
            }
            onSelect()
          }}
          onKeyDown={(event) => {
            if (!isRowActivationKey(event)) {
              return
            }
            event.preventDefault()
            onSelect()
          }}
          className={cn(
            'flex items-center gap-3 rounded-[10px] border border-border bg-card px-3.5 py-3 outline-none transition-colors',
            'hover:bg-accent/60 focus-visible:bg-accent/60',
            selected && 'border-ring/40 bg-accent/60',
            dimmed && 'opacity-60'
          )}
        >
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-control-secondary text-muted-foreground">
            {icon}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex min-w-0 items-center text-[13.5px] font-medium">
              <span className="min-w-0 truncate">{title}</span>
              {titleSuffix}
            </span>
            <span
              className="mt-px min-w-0 truncate text-xs text-muted-foreground"
              title={descriptionTitle}
            >
              {description}
            </span>
          </span>
          {/* Trailing controls (pill, switch, menu) are their own targets; neither a click
              nor an activation key on them should act as a card press. */}
          <span
            className="flex shrink-0 items-center gap-2.5"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {trailing}
          </span>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">{contextMenu}</ContextMenuContent>
    </ContextMenu>
  )
}

/** Icon boxes size their glyphs at 18px, the prototype's data-ics for automation rows. */
export const AUTOMATION_CARD_ICON_SIZE = 18
