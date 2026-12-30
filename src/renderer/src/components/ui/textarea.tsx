import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/class-names'
import { ImeTextarea } from '@/lib/text-input/ime/ime-text-field'
import { FIELD_SURFACE_CLASS } from './field-surface'

const textareaVariants = cva('', {
  variants: {
    variant: {
      default: '',
      code: 'font-mono',
      cell: 'h-full min-h-0 resize-none rounded-none border-0 bg-transparent px-2 py-0 font-mono text-xs shadow-none md:text-xs focus-visible:shadow-none focus-visible:ring-1 focus-visible:ring-inset',
      composite:
        'resize-none rounded-none border-0 bg-transparent p-0 font-mono text-xs leading-5 shadow-none md:text-xs focus-visible:shadow-none focus-visible:ring-0'
    }
  },
  defaultVariants: { variant: 'default' }
})

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'> & VariantProps<typeof textareaVariants>
>(({ className, variant, ...props }, ref) => {
  return (
    <ImeTextarea
      ref={ref}
      data-slot="textarea"
      // Textareas scroll without overflow classes, bypassing scrollbar lint; opt into the dark scrollbar explicitly.
      className={cn(
        FIELD_SURFACE_CLASS,
        'scrollbar-sleek min-h-16 w-full min-w-0 py-2 text-base disabled:pointer-events-none md:text-sm',
        textareaVariants({ variant }),
        className
      )}
      {...props}
    />
  )
})

Textarea.displayName = 'Textarea'

export { Textarea }
