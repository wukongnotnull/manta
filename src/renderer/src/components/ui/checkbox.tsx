'use client'

import * as React from 'react'
import { Check as CheckIcon, Minus as MinusIcon } from '@phosphor-icons/react'
import * as CheckboxPrimitive from 'radix-ui/checkbox'

import { cn } from '@/lib/class-names'

const checkboxClass =
  'size-3.5 shrink-0 rounded-checkbox data-[size=sm]:size-3 data-[size=sm]:rounded-xs border border-control-fill bg-control-fill text-control-ink transition-[color,background-color,border-color] duration-[60ms] motion-reduce:transition-none data-[state=unchecked]:border-control-track data-[state=unchecked]:bg-field'

// The picker row owns focus and activation. Never nest a second button inside it.
function CheckboxIndicator({ checked }: { checked: boolean | 'mixed' }) {
  return (
    <span
      aria-hidden="true"
      data-state={checked ? 'checked' : 'unchecked'}
      className={cn(checkboxClass, 'inline-flex items-center justify-center')}
    >
      {checked === 'mixed' ? (
        <MinusIcon className="size-3" />
      ) : (
        checked && <CheckIcon className="size-3" />
      )}
    </span>
  )
}

function Checkbox({
  className,
  checked,
  size = 'default',
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** `sm`: 12px, for dense rows whose icon column is 12px wide. */
  size?: 'default' | 'sm'
}) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-size={size}
      checked={checked}
      className={cn(
        checkboxClass,
        'peer outline-none focus-visible:ring-2 focus-visible:ring-control-fill/40 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current"
      >
        {checked === 'indeterminate' ? (
          <MinusIcon className={size === 'sm' ? 'size-2.5' : 'size-3'} />
        ) : (
          <CheckIcon className={size === 'sm' ? 'size-2.5' : 'size-3'} />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox, CheckboxIndicator }
