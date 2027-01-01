import * as React from 'react'
import * as SwitchPrimitive from 'radix-ui/switch'
import { Spinner as Loader2 } from '@phosphor-icons/react'

import { cn } from '@/lib/class-names'

const trackClassName =
  'relative box-border inline-flex h-5 w-9 shrink-0 items-center rounded-full border-[0.5px] border-border p-0.5 transition-colors duration-[120ms] ease-in-out motion-reduce:transition-none data-[state=checked]:bg-control-fill data-[state=unchecked]:bg-(--cds-segmented-track)'
const thumbClassName =
  'pointer-events-none block size-3.5 translate-x-0 rounded-full bg-card shadow-xs transition-transform duration-[120ms] ease-swift motion-reduce:transition-none data-[state=checked]:translate-x-4 data-[state=checked]:bg-white'
const compactTrackClassName = 'h-4 w-7 border-0 data-[state=unchecked]:bg-input'
const compactThumbClassName = 'size-3 data-[state=checked]:translate-x-3'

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
        'cursor-pointer outline-none focus-visible:shadow-control-focus disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed',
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
  size?: 'default' | 'compact' | 'menu'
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
      className={cn(
        trackClassName,
        size !== 'default' && compactTrackClassName,
        size === 'menu' && 'data-[disabled=true]:opacity-45',
        className
      )}
      {...props}
    >
      <span
        data-slot="switch-thumb"
        data-state={state}
        className={cn(
          thumbClassName,
          size !== 'default' && compactThumbClassName,
          size === 'menu' && 'dark:data-[state=unchecked]:bg-muted-foreground',
          thumbClasses
        )}
      />
    </span>
  )
}

export { Switch, SwitchIndicator }
