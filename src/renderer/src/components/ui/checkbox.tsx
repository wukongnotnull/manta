'use client'

import * as React from 'react'
import { CheckIcon, MinusIcon } from 'lucide-react'
import * as CheckboxPrimitive from 'radix-ui/checkbox'

import { cn } from '@/lib/class-names'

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
        'peer size-3.5 shrink-0 rounded-checkbox data-[size=sm]:size-3 data-[size=sm]:rounded-xs border border-control-fill bg-control-fill text-control-ink outline-none transition-colors duration-[60ms] motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-control-fill/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=unchecked]:border-control-track data-[state=unchecked]:bg-field',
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

export { Checkbox }
