export const FIELD_SURFACE_CLASS =
  'rounded-lg border border-transparent bg-control-field px-2.5 text-foreground outline-none transition-[border-color,box-shadow] duration-150 ease-swift placeholder:text-control-placeholder focus-visible:shadow-control-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 motion-reduce:transition-none'

export const CONTROL_FIELD_CLASS =
  'bg-control-field border-control-edge text-control-copy duration-200 ease-in-out'
export const CONTROL_FOCUS_CLASS = 'focus-visible:ring-0 focus-visible:shadow-control-focus'

export const SELECT_FIELD_CLASS = `${FIELD_SURFACE_CLASS} ${CONTROL_FIELD_CLASS} ${CONTROL_FOCUS_CLASS} min-w-0 justify-between gap-2 text-xs font-medium`
