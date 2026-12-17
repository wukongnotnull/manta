import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Unregistered, tailwind-merge reads the theme's extra text steps as colors and drops them.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      shadow: ['control-field', 'control-focus', 'control-thumb'],
      ease: ['swift'],
      radius: ['checkbox'],
      text: [
        '2xs',
        '3xs',
        'control-xs',
        'footnote',
        'heading',
        'title',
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
