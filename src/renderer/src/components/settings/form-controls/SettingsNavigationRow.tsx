import { cn } from '@/lib/class-names'
import type React from 'react'
import { CaretRight as ChevronRight } from '@phosphor-icons/react'

export function SettingsNavigationRow({
  ref,
  icon,
  title,
  description,
  path,
  wrapPath,
  value,
  actionLabel,
  showChevron = true,
  onClick
}: {
  ref?: React.Ref<HTMLButtonElement>
  icon?: React.ReactNode
  title: string
  description?: string
  path?: string
  wrapPath?: boolean
  value?: string
  /** Renders a compact secondary button label on the right instead of value + chevron. */
  actionLabel?: string
  showChevron?: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    // oxlint-disable-next-line manta/shared-controls -- custom settings navigation row, not a shared Button treatment.
    <button
      ref={ref}
      type="button"
      data-settings-row=""
      data-settings-row-hover=""
      onClick={onClick}
      className="group/nav-row @container/nav-row relative isolate flex w-full cursor-pointer items-center gap-3 py-[13px] text-left outline-none after:absolute after:-inset-x-2 after:inset-y-0 after:-z-10 after:rounded-lg hover:after:bg-control-ghost-hover focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
    >
      {icon ? <span className="shrink-0 text-muted-foreground">{icon}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-1 @xs/nav-row:flex-row @xs/nav-row:items-center @xs/nav-row:gap-4">
        <span className="min-w-0 flex-1">
          <span className="block wrap-anywhere text-[13.5px] leading-snug font-normal text-foreground">
            {title}
          </span>
          {path ? (
            <span
              className={cn(
                'mt-0.5 block font-mono text-xs text-muted-foreground',
                wrapPath ? 'wrap-anywhere' : 'truncate'
              )}
              title={path}
            >
              {path}
            </span>
          ) : null}
          {description ? (
            <span className="mt-0.5 block wrap-anywhere text-settings-detail leading-relaxed text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
        {actionLabel ? (
          <span className="inline-flex h-6 shrink-0 items-center justify-center rounded-md bg-control-secondary px-2 text-control-xs font-medium text-control-secondary-ink transition-colors group-hover/nav-row:bg-control-secondary-hover">
            {actionLabel}
          </span>
        ) : value ? (
          <span
            className="wrap-anywhere text-settings-detail text-muted-foreground @xs/nav-row:max-w-[45%] @xs/nav-row:truncate"
            title={value}
          >
            {value}
          </span>
        ) : null}
      </span>
      {!actionLabel && showChevron ? (
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
      ) : null}
    </button>
  )
}
