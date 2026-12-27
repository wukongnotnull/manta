// Leave padding to fields with trailing icons; md:text-xs overrides the Input primitive's louder 14px breakpoint.
export const COMPOSER_FIELD_CLASS = 'h-8 text-xs md:text-xs'

// Mirror Input styling so the description matches title/base; no Textarea primitive exists to extend.
export const COMPOSER_TEXTAREA_CLASS =
  'w-full min-w-0 appearance-none rounded-lg border border-transparent bg-control-field px-2 py-1.5 text-xs outline-none transition-shadow placeholder:text-muted-foreground focus-visible:shadow-control-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'

// Use field border tokens because Checkbox's default hairline disappears on sidebar surfaces.
export const COMPOSER_CHECKBOX_CLASS = 'shrink-0 border-input'
