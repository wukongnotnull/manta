'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as TabsPrimitive from 'radix-ui/tabs'
import { useComposedRefs } from 'radix-ui/internal'

import { cn } from '@/lib/class-names'

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn('group/tabs flex gap-2 data-[orientation=horizontal]:flex-col', className)}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'cds-segments relative isolate rounded-full bg-(--cds-segmented-track) p-px',
        line: 'gap-1 bg-transparent'
      },
      size: {
        default: 'group-data-[orientation=horizontal]/tabs:h-8',
        sm: 'group-data-[orientation=horizontal]/tabs:h-7',
        segmented: 'group-data-[orientation=horizontal]/tabs:h-7',
        // Tabs that are a panel's header row: unpadded 12px labels, underline on the row's bottom border.
        header: 'gap-4 p-0 group-data-[orientation=horizontal]/tabs:h-full'
      }
    },
    compoundVariants: [
      {
        variant: 'line',
        size: 'default',
        className: 'group-data-[orientation=horizontal]/tabs:h-9'
      }
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

// Follow Radix selection, including keyboard and controlled changes, without a second value state.
function trackSegment(list: HTMLDivElement | null) {
  if (!list) {
    return
  }
  const sync = () => {
    const tabs = Array.from(list.querySelectorAll(':scope > [role="tab"]'))
    const index = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')
    list.style.setProperty('--segment-count', String(tabs.length || 1))
    list.style.setProperty('--segment-index', String(Math.max(index, 0)))
    list.toggleAttribute('data-has-selection', index !== -1)
  }
  sync()
  const observer = new MutationObserver(sync)
  observer.observe(list, { childList: true, subtree: true, attributeFilter: ['aria-selected'] })
  return () => observer.disconnect()
}

function TabsList({
  className,
  ref,
  variant = 'default',
  size = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  const listRef = useComposedRefs(ref, variant === 'default' ? trackSegment : undefined)
  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={cn(tabsListVariants({ variant, size }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors motion-reduce:transition-none group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=default]/tabs-list:h-full group-data-[variant=default]/tabs-list:min-w-0 group-data-[variant=default]/tabs-list:rounded-full group-data-[variant=default]/tabs-list:border-0 group-data-[variant=default]/tabs-list:px-3 group-data-[variant=default]/tabs-list:text-xs group-data-[variant=default]/tabs-list:font-normal group-data-[variant=default]/tabs-list:data-[state=active]:font-medium',
        'group-data-[variant=default]/tabs-list:truncate group-data-[variant=default]/tabs-list:text-(--cds-segmented-label) group-data-[variant=default]/tabs-list:hover:text-(--cds-segmented-hover) group-data-[variant=default]/tabs-list:data-[state=active]:text-(--cds-segmented-ink)',
        'group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent',
        'group-data-[size=sm]/tabs-list:gap-1 group-data-[size=sm]/tabs-list:text-xs',
        'group-data-[size=header]/tabs-list:h-full group-data-[size=header]/tabs-list:flex-none group-data-[size=header]/tabs-list:border-0 group-data-[size=header]/tabs-list:px-0 group-data-[size=header]/tabs-list:py-0 group-data-[size=header]/tabs-list:text-xs group-data-[size=header]/tabs-list:font-normal group-data-[size=header]/tabs-list:data-[state=active]:font-medium group-data-[size=header]/tabs-list:group-data-[orientation=horizontal]/tabs:after:bottom-[-1px]',
        'data-[state=active]:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
