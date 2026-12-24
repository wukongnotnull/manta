import { useTranslate } from '@/i18n/use-translate'
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group'

export type PluginFilterChoice = {
  value: string
  label: string
  count?: number
  icon?: React.ReactNode
}

function FilterRow({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-6 w-13 shrink-0 items-center text-[11.5px] font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  )
}

/** One labeled row of single-select segments with per-option counts, after the prototype's filter rows. */
export function PluginFilterRow({
  label,
  allLabel,
  allCount,
  choices,
  value,
  onChange
}: {
  label: string
  allLabel: string
  allCount?: number
  choices: readonly PluginFilterChoice[]
  /** The chosen choice's value; 'all' means no narrowing. */
  value: string
  onChange: (value: string) => void
}): React.JSX.Element {
  return (
    <FilterRow label={label}>
      <ToggleGroup
        type="single"
        variant="segmented"
        size="xs"
        spacing={1}
        value={value}
        // Why: picking the chosen segment again clears it in radix, which reads as All here.
        onValueChange={(next) => onChange(next || 'all')}
        aria-label={label}
        className="max-w-full flex-wrap"
      >
        <ToggleGroupItem value="all" aria-label={allLabel}>
          {allLabel}
          {allCount !== undefined ? (
            <span className="tabular-nums text-muted-foreground">{allCount}</span>
          ) : null}
        </ToggleGroupItem>
        {choices.map((choice) => (
          <ToggleGroupItem key={choice.value} value={choice.value}>
            {choice.icon}
            {choice.label}
            {choice.count !== undefined ? (
              <span className="tabular-nums text-muted-foreground">{choice.count}</span>
            ) : null}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FilterRow>
  )
}

/** The prototype's three narrowing rows: source, kind, install state. */
type RowProps = Omit<React.ComponentProps<typeof PluginFilterRow>, 'label'>

export function PluginFilterRows({
  source,
  type,
  state
}: {
  source: RowProps | null
  type: RowProps | null
  state: RowProps
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="space-y-1.5">
      {source ? (
        <PluginFilterRow
          {...source}
          label={t('auto.components.plugins.PluginFilterRows.source', 'Source')}
        />
      ) : null}
      {type ? (
        <PluginFilterRow
          {...type}
          label={t('auto.components.plugins.PluginFilterRows.type', 'Type')}
        />
      ) : null}
      <PluginFilterRow
        {...state}
        label={t('auto.components.plugins.PluginFilterRows.state', 'State')}
      />
    </div>
  )
}
