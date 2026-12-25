import { cn } from '@/lib/class-names'

export type CapabilitiesKind = 'skills' | 'plugins' | 'shared'

/** Prototype underline tabs: active carries an ink bar and a count pill. */
export function CapabilitiesKindTabs({
  kind,
  counts,
  labels,
  ariaLabel,
  onChange
}: {
  kind: CapabilitiesKind
  counts: Record<CapabilitiesKind, number | null>
  labels: Record<CapabilitiesKind, string>
  ariaLabel: string
  onChange: (kind: CapabilitiesKind) => void
}): React.JSX.Element {
  return (
    <nav className="mb-4 flex items-center gap-5" aria-label={ariaLabel}>
      {(['skills', 'plugins', 'shared'] as const).map((key) => {
        const active = key === kind
        const count = counts[key]
        return (
          // oxlint-disable-next-line manta/shared-controls -- the catalog kind switcher is an underline tab strip at 13.5px with counts, a bespoke treatment no shared variant covers.
          <button
            key={key}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(key)}
            className={cn(
              'relative flex cursor-pointer items-center gap-1.5 border-0 bg-transparent pt-1 pb-2 text-[13.5px] transition-colors',
              active
                ? 'font-medium text-foreground'
                : 'text-muted-foreground/80 hover:text-muted-foreground'
            )}
          >
            {labels[key]}
            {active && typeof count === 'number' ? (
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
                {count}
              </span>
            ) : null}
            {active ? (
              <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-foreground" />
            ) : null}
          </button>
        )
      })}
    </nav>
  )
}
