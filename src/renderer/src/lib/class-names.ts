import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Unregistered, tailwind-merge classifies custom theme tokens as colors and drops or fails to merge them.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      shadow: ['control-field', 'control-focus', 'control-thumb', 'floating', 'notice'],
      ease: ['swift'],
      radius: ['checkbox'],
      spacing: [
        'card-gutter',
        'pane-card-gap',
        'tab-strip-gap',
        'tab-strip-inset',
        'pill',
        'pane-card-header'
      ],
      text: [
        '2xs',
        '3xs',
        'control-xs',
        'footnote',
        'heading',
        'title',
        'chat-activity',
        'chat-code',
        'settings-detail',
        'settings-heading'
      ]
    }
  }
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
