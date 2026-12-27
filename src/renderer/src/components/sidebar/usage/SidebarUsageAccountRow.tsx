import React, { useState } from 'react'
import { Check } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { isKeyboardOrVirtualFocus } from '@/lib/keyboard/keyboard-input-modality'
import { PausedAccountBadge } from '../../settings/accounts/paused-account-badge'

/** Standalone open-claude-ui account switch row for inline Popover panels (no DropdownMenu parent). */
export function SidebarUsageAccountRow({
  label,
  detail,
  active,
  paused = false,
  disabled = false,
  onSelect,
  children,
  action
}: {
  label: string
  detail?: string | null
  active: boolean
  paused?: boolean
  disabled?: boolean
  onSelect: () => void
  children?: React.ReactNode
  action?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const [keyboardFocused, setKeyboardFocused] = useState(false)

  return (
    <div
      data-current={active ? 'true' : undefined}
      data-paused={paused ? 'true' : undefined}
      className={cn(
        'flex items-center gap-1 rounded-md transition-colors duration-150 ease-swift',
        active ? 'bg-accent' : !disabled && 'hover:bg-accent/70'
      )}
    >
      <Button
        type="button"
        variant="hit-zone"
        size="inlineInherit"
        title={detail ? `${label}\n${detail}` : label}
        disabled={disabled}
        aria-current={active ? 'true' : undefined}
        onClick={onSelect}
        onFocus={() => {
          if (paused) {
            setKeyboardFocused(isKeyboardOrVirtualFocus())
          }
        }}
        onBlur={() => setKeyboardFocused(false)}
        className="min-w-0 flex-1"
      >
        <span className="flex w-full min-w-0 items-center gap-1.5 px-1.5 py-1.5 text-left text-xs text-foreground">
          <span className={cn('flex w-3.5 shrink-0 justify-center', paused && 'opacity-60')}>
            {active ? (
              <>
                <Check className="size-3.5 text-foreground" aria-hidden="true" />
                <span className="sr-only">
                  {t('auto.components.status.bar.StatusBar.ff0fbe9311', 'Active')}
                </span>
              </>
            ) : null}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={cn('min-w-0 truncate font-medium', paused && 'opacity-60')}>
                {label}
              </span>
              {paused ? <PausedAccountBadge keyboardOpen={keyboardFocused} /> : null}
            </span>
            {detail ? (
              <span
                className={cn('truncate text-2xs text-muted-foreground', paused && 'opacity-60')}
              >
                {detail}
              </span>
            ) : null}
          </span>
          {children ? (
            <span className={cn('w-[45%] max-w-40 shrink-0 text-xs', paused && 'opacity-60')}>
              {children}
            </span>
          ) : null}
        </span>
      </Button>
      {action ? <div className="shrink-0 pr-1">{action}</div> : null}
    </div>
  )
}
