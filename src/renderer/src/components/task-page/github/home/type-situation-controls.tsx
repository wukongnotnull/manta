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
  radioTab,
  active,
  onClick
}: {
  label: string
  count?: number
  radioTab?: number
  active: boolean
  onClick: () => void
}): React.JSX.Element {
  const intlLocale = useIntlLocale()
  return (
    // oxlint-disable-next-line manta/shared-controls -- segmented filter is a bespoke prototype control.
    <button
      type="button"
      role={radioTab == null ? undefined : 'radio'}
      tabIndex={radioTab}
      aria-checked={radioTab == null ? undefined : active}
      aria-pressed={radioTab == null ? active : undefined}
      onClick={onClick}
      className={cn(
        'h-[26px] max-w-full truncate cursor-pointer rounded-full px-[11px] text-[12px] leading-normal font-medium transition-colors focus-visible:shadow-control-focus focus-visible:outline-none',
        active
          ? 'bg-card text-foreground shadow-sm'
          : 'bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground'
      )}
    >
      {label}
      {count != null ? (
        <span className={cn('tabular-nums text-muted-foreground', radioTab != null && 'ml-1.5')}>
          {radioTab == null && ' '}
          {count.toLocaleString(intlLocale)}
        </span>
      ) : null}
    </button>
  )
}

export function PillRow({
  label,
  children,
  radio = false
}: {
  label: string
  children: React.ReactNode
  radio?: boolean
}): React.JSX.Element {
  return (
    <div className={cn('flex gap-3', radio ? 'items-center' : 'items-start')}>
      <span
        className={cn(
          'w-[52px] whitespace-nowrap shrink-0 text-[11.5px] leading-normal font-medium text-muted-foreground',
          !radio && 'pt-1.5'
        )}
      >
        {label}
      </span>
      <div
        role={radio ? 'radiogroup' : 'group'}
        aria-label={label}
        onKeyDown={
          radio
            ? (e) => {
                if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                  return
                }
                const buttons = e.currentTarget.querySelectorAll('button')
                const next = buttons[e.target === buttons[0] ? 1 : 0]
                e.preventDefault()
                next?.focus()
                next?.click()
              }
            : undefined
        }
        className="flex min-w-0 flex-wrap items-center gap-x-0.5 gap-y-1 rounded-2xl bg-muted p-[3px]"
      >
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
      <span className="flex items-center gap-1 px-2 text-[12px] leading-normal text-muted-foreground">
        {label}
        <ChevronDown className="size-[9px]" />
      </span>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- the 11.5px facet trigger with a 9px chevron matches the prototype's filter row, below shared control sizes. */}
        <button
          type="button"
          className={cn(
            'flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent h-6 px-2 text-[11.5px] leading-normal transition-colors hover:bg-accent/60',
            value ? 'font-medium text-foreground' : 'text-muted-foreground'
          )}
        >
          {value ? `${label}: ${value}` : label}
          <ChevronDown className="size-[9px]" />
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
