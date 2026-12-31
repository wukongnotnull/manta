import { cn } from '@/lib/class-names'
import { useIntlLocale } from '@/i18n/use-translate'
import { Check, CaretDown as ChevronDown } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from '@/components/ui/dropdown-menu'

export function Pill({
  label,
  count,
  active,
  onClick
}: {
  label: string
  count?: number
  active: boolean
  onClick: () => void
}): React.JSX.Element {
  const intlLocale = useIntlLocale()
  return (
    // oxlint-disable-next-line manta/shared-controls -- segmented filter is a bespoke prototype control.
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-[26px] max-w-full truncate cursor-pointer rounded-full px-[11px] text-[12px] transition-colors focus-visible:shadow-control-focus focus-visible:outline-none',
        active
          ? 'bg-card font-medium text-foreground shadow-sm'
          : 'bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground'
      )}
    >
      {label}
      {count != null ? (
        <span
          className={cn('tabular-nums', active ? 'text-foreground/70' : 'text-muted-foreground')}
        >
          {' '}
          {count.toLocaleString(intlLocale)}
        </span>
      ) : null}
    </button>
  )
}

export function PillRow({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-start gap-3">
      <span className="w-32 @max-[30rem]/rail-page:w-20 shrink-0 pt-1.5 text-[11.5px] font-medium text-muted-foreground">
        {label}
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-y-1 rounded-2xl bg-muted p-[3px]">
        {children}
      </div>
    </div>
  )
}

export function FacetSelect({
  label,
  value,
  options,
  onSelect
}: {
  label: string
  value: string | null
  options: string[]
  onSelect: (v: string) => void
}): React.JSX.Element {
  if (options.length === 0) {
    return (
      <span className="flex items-center gap-1 px-1 text-[12px] text-muted-foreground/70">
        {label}
        <ChevronDown className="size-2.5" />
      </span>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- the 12px facet trigger with a 10px chevron matches the prototype's filter row, below shared control sizes. */}
        <button
          type="button"
          className={cn(
            'flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1.5 py-1 text-[12px] transition-colors hover:bg-accent/60',
            value ? 'font-medium text-foreground' : 'text-muted-foreground'
          )}
        >
          {value ? `${label}: ${value}` : label}
          <ChevronDown className="size-2.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((option) => (
          <DropdownMenuItem key={option} onClick={() => onSelect(option)}>
            <span className="flex-1 truncate">{option}</span>
            {value === option ? <Check className="size-3.5" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
