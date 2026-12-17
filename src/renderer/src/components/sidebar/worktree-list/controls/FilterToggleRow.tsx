import React from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenuShortcut } from '@/components/ui/dropdown-menu'
import { SwitchIndicator } from '@/components/ui/switch'
import { cn } from '@/lib/class-names'

export function FilterToggleRow({
  icon,
  label,
  ariaLabel,
  checked,
  onChange,
  shortcutLabel,
  indented = false
}: {
  icon: React.ReactNode
  label: string
  /** Full sentence for assistive tech when `label` only reads in visual context. */
  ariaLabel?: string
  checked: boolean
  onChange: (next: boolean) => void
  shortcutLabel?: string
  indented?: boolean
}) {
  return (
    <Button
      variant="picker-item"
      size="picker-item"
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className="items-start justify-between"
    >
      <span
        className={cn(
          'inline-flex items-start gap-2',
          indented ? 'ms-5 text-muted-foreground' : 'text-foreground'
        )}
      >
        <span className="text-muted-foreground mt-0.5">{icon}</span>
        {label}
      </span>
      <span className="inline-flex items-center gap-2 mt-0.5">
        {shortcutLabel ? <DropdownMenuShortcut>{shortcutLabel}</DropdownMenuShortcut> : null}
        <SwitchIndicator checked={checked} size="compact" />
      </span>
    </Button>
  )
}
