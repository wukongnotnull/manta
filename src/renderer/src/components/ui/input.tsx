import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/class-names'
import { ImeInput } from '@/lib/text-input/ime/ime-text-field'
import { CONTROL_FIELD_CLASS, CONTROL_FOCUS_CLASS, FIELD_SURFACE_CLASS } from './field-surface'

const inputVariants = cva('', {
  variants: {
    variant: {
      default: '',
      name: 'h-9.5 font-medium not-focus:text-ellipsis',
      identity:
        'h-8 border-0 bg-transparent px-0 text-xl font-semibold shadow-none md:text-xl dark:bg-transparent',
      code: 'font-mono text-xs md:text-xs',
      numeric: 'number-input-clean tabular-nums',
      // A large centered name with an underline, for a dialog whose first job is naming something.
      heading:
        'h-auto rounded-none border-0 border-b-1 bg-transparent px-9 pt-1 pb-2 text-center text-2xl font-semibold shadow-none placeholder:font-medium hover:border-ring focus-visible:border-foreground focus-visible:shadow-none focus-visible:ring-0 md:text-2xl dark:bg-transparent',
      // Framed search field inside the Settings sidebar.
      sidebarSearch:
        'h-8 bg-control-search border-control-search-edge shadow-none not-focus:text-ellipsis md:text-xs',
      // Compact borderless search field inside the Settings modal sidebar (manta-ui).
      sidebarSearchModal:
        'h-[30px] border-0 bg-control-search text-[12.5px] shadow-none not-focus:text-ellipsis md:text-[12.5px]'
    },
    surface: {
      default: '',
      // Selector-like controls use the filled field without a compound control edge.
      filled: '',
      background:
        'bg-background text-foreground placeholder:text-muted-foreground dark:bg-background',
      // A bare text run inside a field that draws its own fill, border and focus ring.
      embedded:
        'h-auto border-0 bg-transparent px-0 text-sm shadow-none focus-visible:shadow-none focus-visible:ring-0 dark:bg-transparent',
      // Text edited in place, such as a name: one line of the surrounding type, no box, so nothing moves.
      inline:
        'h-[1lh] rounded-none border-0 bg-transparent p-0 shadow-none focus-visible:shadow-none focus-visible:ring-0 dark:bg-transparent',
      // A bare compact search run inside a menu or popover; the caret alone carries focus.
      menuSearch:
        'h-9 rounded-none border-0 bg-transparent px-0 text-xs font-normal text-foreground shadow-none placeholder:font-normal placeholder:text-muted-foreground focus-visible:border-0 focus-visible:shadow-none focus-visible:ring-0 aria-invalid:border-0 aria-invalid:ring-0 md:text-xs dark:bg-transparent'
    },
    density: {
      default: '',
      // pl/pr, not px: a later sheet re-emits px-2, which would beat the leading icon's pl-8.
      compact: 'h-7 border-border pr-2 pl-2 text-xs shadow-none md:text-xs',
      // Text that matches 30px list rows, for a field drawn among them.
      row: 'text-settings-detail md:text-settings-detail'
    },
    /** Room for an absolutely positioned icon at the start, such as a search glass. */
    inset: {
      default: '',
      leadingIcon: 'pl-8',
      // Aligns input text to the 48px sidebar label rail (12px gutter + 1px border + 35px padding).
      sidebarSearchIcon: 'pl-[35px]',
      // Matches manta-ui modal settings search icon (10px inset + 13px icon + 5px gap).
      sidebarSearchModalIcon: 'pl-7',
      wideLeadingIcon: 'pl-11.25'
    },
    // Reserves room for an icon button absolutely positioned inside the field's right edge.
    adornment: {
      none: '',
      trailing: 'pr-8',
      clearButton: 'pr-9',
      warningAndClear: 'pr-20',
      shortcut: 'pr-16 group-focus-within/rail-search:pr-8 @max-[40rem]/rail-page:pr-8',
      shortcutStatic: 'pr-16',
      shortcutAndClear: 'pr-16 @max-[40rem]/rail-page:pr-8'
    },
    focusFeedback: {
      default: '',
      border: 'focus-visible:border-ring/70 focus-visible:shadow-none focus-visible:ring-0',
      quiet: 'focus-visible:border-border focus-visible:shadow-none focus-visible:ring-0'
    }
  },
  compoundVariants: [
    {
      variant: 'default',
      surface: 'default',
      density: 'default',
      className: `${CONTROL_FIELD_CLASS} md:text-footnote`
    },
    {
      variant: 'default',
      surface: 'default',
      focusFeedback: 'default',
      className: CONTROL_FOCUS_CLASS
    }
  ],
  defaultVariants: {
    variant: 'default',
    surface: 'default',
    density: 'default',
    inset: 'default',
    adornment: 'none',
    focusFeedback: 'default'
  }
})

const Input = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'> & VariantProps<typeof inputVariants>
>(
  (
    { className, type, variant, surface, density, inset, adornment, focusFeedback, ...props },
    ref
  ) => {
    return (
      <ImeInput
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          FIELD_SURFACE_CLASS,
          'h-8 w-full min-w-0 appearance-none py-1 text-base file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground disabled:pointer-events-none md:text-sm',
          inputVariants({
            variant,
            surface: surface ?? undefined,
            density,
            inset,
            adornment,
            focusFeedback
          }),
          className
        )}
        {...props}
      />
    )
  }
)

Input.displayName = 'Input'

export { Input }
