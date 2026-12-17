import { useRef } from 'react'
import type React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'
import { cn } from '@/lib/class-names'

type SegmentedOption<T extends string | number> = {
  value: T
  label: React.ReactNode
  disabled?: boolean
  ariaLabel?: string
  tooltip?: React.ReactNode
}

type SegmentedControlProps<T extends string | number> = {
  value: T
  onChange: (value: T) => void
  options: readonly SegmentedOption<T>[]
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  size?: 'icon' | 'sm' | 'md'
  equalWidth?: boolean
  wrap?: boolean
  overlayTooltip?: boolean
}

function findNextEnabledIndex<T extends string | number>(
  options: readonly SegmentedOption<T>[],
  startIndex: number,
  step: 1 | -1 | 'first' | 'last'
): number {
  const count = options.length
  if (count === 0) {
    return -1
  }
  if (step === 'first') {
    return options.findIndex((opt) => !opt.disabled)
  }
  if (step === 'last') {
    for (let i = count - 1; i >= 0; i -= 1) {
      if (!options[i].disabled) {
        return i
      }
    }
    return -1
  }
  for (let offset = 1; offset <= count; offset += 1) {
    const candidate = (startIndex + step * offset + count) % count
    if (!options[candidate].disabled) {
      return candidate
    }
  }
  return -1
}

export function SegmentedControl<T extends string | number>({
  value,
  onChange,
  options,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  size = 'md',
  equalWidth = false,
  wrap: wrapOverride,
  overlayTooltip = false
}: SegmentedControlProps<T>): React.JSX.Element {
  const wrap = wrapOverride ?? (size !== 'icon' && !equalWidth)
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeIndex = options.findIndex((opt) => opt.value === value && !opt.disabled)
  const firstEnabledIndex = options.findIndex((opt) => !opt.disabled)
  const tabStopIndex = activeIndex !== -1 ? activeIndex : firstEnabledIndex

  const moveSelection = (startIndex: number, step: 1 | -1 | 'first' | 'last'): void => {
    const nextIndex = findNextEnabledIndex(options, startIndex, step)
    if (nextIndex !== -1) {
      if (options[nextIndex].value !== value) {
        onChange(options[nextIndex].value)
      }
      buttonRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <div
      role="radiogroup"
      data-slot="segmented-control"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      className={cn(
        'cds-choice-track inline-flex items-stretch',
        equalWidth && 'w-full',
        wrap && 'max-w-full flex-wrap'
      )}
    >
      {options.map((opt, index) => {
        const active = opt.value === value
        // Keep unavailable options with explanatory tooltips reachable by Tab while enabled radios rove on arrows.
        const tabIndex = index === tabStopIndex || (opt.disabled && opt.tooltip != null) ? 0 : -1
        const button = (
          <button
            key={String(opt.value)}
            ref={(el) => {
              buttonRefs.current[index] = el
            }}
            type="button"
            role="radio"
            data-slot="segment"
            aria-checked={active}
            aria-label={opt.ariaLabel}
            tabIndex={tabIndex}
            // Keep unavailable options focusable for explanatory tooltips; the click guard enforces aria-disabled.
            aria-disabled={opt.disabled}
            onClick={() => {
              if (!opt.disabled) {
                onChange(opt.value)
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                event.preventDefault()
                moveSelection(index, 1)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                event.preventDefault()
                moveSelection(index, -1)
              } else if (event.key === 'Home') {
                event.preventDefault()
                moveSelection(index, 'first')
              } else if (event.key === 'End') {
                event.preventDefault()
                moveSelection(index, 'last')
              }
            }}
            className={cn(
              'cds-choice text-center text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring',
              size === 'icon'
                ? 'grid h-6.5 w-7 place-items-center'
                : size === 'sm'
                  ? 'min-h-6.5 px-2 py-0.5'
                  : 'min-h-7.5 px-3 py-1',
              equalWidth && 'min-w-0 flex-1 wrap-anywhere',
              wrap && size !== 'icon' && 'grow [overflow-wrap:anywhere]',
              opt.disabled && 'cursor-not-allowed',
              opt.disabled && !active && 'opacity-50'
            )}
          >
            {opt.label}
          </button>
        )
        if (opt.tooltip == null) {
          return button
        }
        return (
          <Tooltip key={String(opt.value)}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent
              side="top"
              sideOffset={4}
              style={overlayTooltip ? { zIndex: 110 } : undefined}
            >
              {opt.tooltip}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
