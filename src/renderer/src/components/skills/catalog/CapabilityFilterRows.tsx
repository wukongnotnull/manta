import { MagnifyingGlass as Search } from '@phosphor-icons/react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'

/** Chip label with the prototype's muted trailing count. */
export function filterChipLabel(label: string, count: number | null): React.ReactNode {
  return (
    <>
      {label}
      {typeof count === 'number' ? (
        <>
          {' '}
          <span className="tabular-nums text-muted-foreground/70">{count}</span>
        </>
      ) : null}
    </>
  )
}

/** One labeled filter row: small muted rail label, wrapping segmented control. */
export function CapabilityFilterRow<T extends string>({
  label,
  value,
  options,
  onChange,
  ariaLabel
}: {
  label: string
  value: T
  options: readonly { value: T; label: string; count: number | null }[]
  onChange: (value: T) => void
  ariaLabel: string
}): React.JSX.Element {
  return (
    <div className="flex items-start gap-3">
      <span className="w-[52px] shrink-0 pt-1.5 text-[11.5px] font-medium text-muted-foreground/80">
        {label}
      </span>
      <SegmentedControl
        value={value}
        onChange={onChange}
        ariaLabel={ariaLabel}
        options={options.map((option) => ({
          value: option.value,
          label: filterChipLabel(option.label, option.count)
        }))}
      />
    </div>
  )
}

/** Prototype search row: full-width field, `visible / total` tally, clear action while filtered. */
export function CapabilitySearchRow({
  query,
  placeholder,
  ariaLabel,
  resultCount,
  totalCount,
  filtered,
  clearLabel,
  onQueryChange,
  onClear
}: {
  query: string
  placeholder: string
  ariaLabel: string
  resultCount: number
  totalCount: number | null
  filtered: boolean
  clearLabel: string
  onQueryChange: (query: string) => void
  onClear: () => void
}): React.JSX.Element {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[min(240px,100%)] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/80" />
        <Input
          type="search"
          aria-label={ariaLabel}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          density="compact"
          surface="background"
          inset="leadingIcon"
          className="h-8 w-full"
        />
      </div>
      <span
        role="status"
        className="text-[12px] whitespace-nowrap tabular-nums text-muted-foreground/80"
      >
        {resultCount}
        {typeof totalCount === 'number' ? ` / ${totalCount}` : ''}
      </span>
      {filtered ? (
        <Button type="button" variant="ghost" size="xs" onClick={onClear}>
          {clearLabel}
        </Button>
      ) : null}
    </div>
  )
}
