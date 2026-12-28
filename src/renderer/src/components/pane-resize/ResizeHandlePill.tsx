import type React from 'react'
import { cn } from '@/lib/class-names'

/**
 * Unified resize handle indicator matching split-view gutters (main.css):
 * invisible at rest, centered 36x2px (horizontal) or 2x36px (vertical) rounded clay pill
 * on hover/drag, muted-foreground on keyboard focus-visible.
 * Requires `group` on the parent resize-handle element.
 */
export function ResizeHandlePill({
  orientation,
  active = false,
  className
}: {
  orientation: 'horizontal' | 'vertical'
  active?: boolean
  className?: string
}): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      data-resize-handle-pill=""
      className={cn(
        'pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 transition-opacity duration-120 ease-out motion-reduce:transition-none',
        orientation === 'horizontal' ? 'h-0.5 w-9' : 'h-9 w-0.5',
        'group-focus-visible:bg-muted-foreground group-focus-visible:opacity-100',
        'group-hover:bg-[var(--split-divider-setting,var(--cds-clay))] group-hover:opacity-100',
        'group-active:bg-[var(--split-divider-setting,var(--cds-clay))] group-active:opacity-100',
        'group-data-[dragging=true]:bg-[var(--split-divider-setting,var(--cds-clay))] group-data-[dragging=true]:opacity-100 group-data-[dragging=true]:transition-none',
        active && 'bg-[var(--split-divider-setting,var(--cds-clay))] opacity-100 transition-none',
        className
      )}
    />
  )
}
