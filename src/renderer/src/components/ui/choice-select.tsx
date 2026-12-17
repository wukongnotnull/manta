import type { ReactNode } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

type ChoiceSelectProps = {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: readonly { value: string; label: string }[]
  allowEmpty?: boolean
  disabled?: boolean
  icon?: ReactNode
  size?: 'sm' | 'default'
}

// Radix reserves the empty string. Prefix every key so even a file named "none" can be selected.
export function ChoiceSelect({
  label,
  value,
  onValueChange,
  options,
  allowEmpty,
  disabled,
  icon,
  size
}: ChoiceSelectProps) {
  const selected = options.find((option) => option.value === value)
  return (
    <Select
      value={`:${value}`}
      onValueChange={(next) => onValueChange(next.slice(1))}
      disabled={disabled}
    >
      <SelectTrigger aria-label={label} className="w-full shrink" size={size}>
        {icon}
        <SelectValue>
          <span className="block truncate">{selected?.label ?? label}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="w-(--radix-select-trigger-width)">
        {allowEmpty ? <SelectItem value=":">{label}</SelectItem> : null}
        {options.map((option) => (
          <SelectItem key={option.value} value={`:${option.value}`} textValue={option.label}>
            <span className="break-all">{option.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
