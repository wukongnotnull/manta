'use client'

import * as React from 'react'
import type { VariantProps } from 'class-variance-authority'
import * as ToggleGroupPrimitive from 'radix-ui/toggle-group'

import { cn } from '@/lib/class-names'
import { toggleVariants } from '@/components/ui/toggle'

type ToggleGroupVariantProps = Omit<VariantProps<typeof toggleVariants>, 'variant'> & {
  variant?:
    | VariantProps<typeof toggleVariants>['variant']
    | 'segmented-card'
    | 'segmented-pill'
    | 'underline'
}

const ToggleGroupContext = React.createContext<
  ToggleGroupVariantProps & {
    spacing?: number
    density?: 'default' | 'compact'
  }
>({
  size: 'default',
  variant: 'default',
  spacing: 0
})

function ToggleGroup({
  className,
  variant,
  size,
  spacing = 0,
  density = 'default',
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  ToggleGroupVariantProps & {
    spacing?: number
    density?: 'default' | 'compact'
  }) {
  // Multi-select filters need independent chips rather than a single moving selection.
  const singleTrack = props.type === 'single' && variant === 'segmented'
  const contextValue = React.useMemo(
    () => ({
      variant: singleTrack ? ('segmented-pill' as const) : variant,
      size,
      spacing,
      density
    }),
    [variant, size, spacing, density, singleTrack]
  )

  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      style={{ '--gap': spacing } as React.CSSProperties}
      className={cn(
        'group/toggle-group flex w-fit items-center gap-[--spacing(var(--gap))] data-[spacing=default]:data-[variant=outline]:shadow-xs',
        variant === 'segmented-card'
          ? 'cds-choice-track grid w-full grid-cols-2'
          : variant === 'segmented-pill'
            ? 'cds-choice-track shrink-0'
            : singleTrack
              ? 'cds-choice-track max-w-full'
              : 'rounded-md',
        // A rail page's view row: flush tabs sharing the toolbar's bottom hairline.
        variant === 'underline' && 'h-full shrink-0 items-stretch gap-4.5 rounded-none',
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={contextValue}>{children}</ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> & ToggleGroupVariantProps) {
  const context = React.useContext(ToggleGroupContext)
  const selectedVariant = context.variant || variant
  const segmented = selectedVariant === 'segmented-card' || selectedVariant === 'segmented-pill'

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={selectedVariant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      className={cn(
        segmented
          ? 'cds-choice inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50'
          : toggleVariants({
              variant: selectedVariant === 'underline' ? 'default' : selectedVariant,
              size: context.size || size
            }),
        'w-auto min-w-0 shrink-0 px-3 focus:z-10 focus-visible:z-10',
        context.density === 'compact' ? 'data-[size=xs]:px-1' : 'data-[size=xs]:px-2',
        !segmented &&
          'data-[spacing=0]:rounded-none data-[spacing=0]:shadow-none data-[spacing=0]:first:rounded-l-md data-[spacing=0]:last:rounded-r-md data-[spacing=0]:data-[variant=outline]:border-l-0 data-[spacing=0]:data-[variant=outline]:first:border-l',
        selectedVariant === 'segmented-card' && 'h-7.5',
        selectedVariant === 'segmented-pill' && 'h-5.5 px-2 data-[size=sm]:h-6.5',
        selectedVariant === 'underline' && RAIL_UNDERLINE_ITEM_CLASS,
        className
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

/**
 * One underline view item: full band height, 2px bar on the band's bottom hairline when on. Exported so a page's
 * navigation row (buttons with aria-current) looks identical to a view row.
 */
const RAIL_UNDERLINE_ITEM_CLASS =
  "relative h-full gap-1.5 rounded-none border-0 bg-transparent px-0 text-xs font-medium text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground focus-visible:ring-inset data-[state=on]:bg-transparent data-[state=on]:text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-t-sm after:bg-transparent after:content-[''] data-[state=on]:after:bg-foreground aria-[current=page]:text-foreground aria-[current=page]:after:bg-foreground"

export { ToggleGroup, ToggleGroupItem, RAIL_UNDERLINE_ITEM_CLASS }
