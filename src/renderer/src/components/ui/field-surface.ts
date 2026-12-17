export const FIELD_SURFACE_CLASS =
  'rounded-lg border border-input bg-field px-3 text-foreground shadow-xs outline-none transition-[border-color,box-shadow] duration-150 ease-swift placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/30 motion-reduce:transition-none'

export const CONTROL_FIELD_CLASS =
  'bg-control-field border-control-edge text-control-copy shadow-control-field duration-200 ease-in-out'
export const CONTROL_FOCUS_CLASS =
  'focus-visible:ring-0 focus-visible:shadow-control-focus focus-visible:border-control-fill'

export const SELECT_FIELD_CLASS = `${FIELD_SURFACE_CLASS} ${CONTROL_FIELD_CLASS} ${CONTROL_FOCUS_CLASS} min-w-0 justify-between gap-2 text-xs font-medium`
