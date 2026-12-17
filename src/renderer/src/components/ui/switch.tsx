import * as React from 'react'
import * as SwitchPrimitive from 'radix-ui/switch'
import { Loader2 } from 'lucide-react'

import { cn } from '@/lib/class-names'

const trackClassName =
  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ease-in-out motion-reduce:transition-none data-[state=checked]:bg-control-fill data-[state=unchecked]:bg-control-track'
const thumbClassName =
  'pointer-events-none block size-5 translate-x-0 rounded-full bg-white shadow-control-thumb transition-transform duration-200 ease-in-out motion-reduce:transition-none data-[state=checked]:translate-x-5'
const compactTrackClassName = 'h-3.5 w-6'
const compactThumbClassName = 'size-2.5 data-[state=checked]:translate-x-2.5'

type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: 'default' | 'compact'
  thumbClassName?: string
  /**
   * A change waiting to finish: a spinner in the thumb. `turning-on` also shows the track half on,
   * for a switch shown On before that value is saved.
   */
  pending?: 'turning-on' | 'saving'
}

function Switch({
  className,
  size = 'default',
  thumbClassName: thumbClasses,
  pending,
  ...props
}: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        trackClassName,
        size === 'compact' && compactTrackClassName,
        'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed',
        // A pending switch is unavailable but stays at full strength; its spinner says why.
        !pending && 'aria-disabled:opacity-50',
        pending === 'turning-on' && 'data-[state=checked]:bg-control-fill/45',
        className
      )}
      aria-busy={pending ? true : undefined}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          thumbClassName,
          size === 'compact' && compactThumbClassName,
          pending && 'flex items-center justify-center',
          thumbClasses
        )}
      >
        {pending ? (
          <Loader2
            aria-hidden="true"
            className={cn(
              'animate-spin text-control-spinner motion-reduce:animate-none',
              size === 'compact' ? 'size-2' : 'size-2.5'
            )}
          />
        ) : null}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  )
}

type SwitchIndicatorProps = Omit<React.ComponentProps<'span'>, 'children'> & {
  checked: boolean
  size?: 'default' | 'compact'
  thumbClassName?: string
}

function SwitchIndicator({
  checked,
  className,
  size = 'default',
  thumbClassName: thumbClasses,
  ...props
}: SwitchIndicatorProps) {
  const state = checked ? 'checked' : 'unchecked'
  return (
    <span
      aria-hidden="true"
      data-slot="switch-indicator"
      data-state={state}
      className={cn(trackClassName, size === 'compact' && compactTrackClassName, className)}
      {...props}
    >
      <span
        data-slot="switch-thumb"
        data-state={state}
        className={cn(thumbClassName, size === 'compact' && compactThumbClassName, thumbClasses)}
      />
    </span>
  )
}

export { Switch, SwitchIndicator }
