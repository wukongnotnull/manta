/** Canonical faint manta-ui backdrop shared by Settings, Dialog, CommandDialog, Sheet, and Onboarding. */
export const MODAL_SCRIM_CLASS = 'bg-(--cds-backdrop)'

/** Full-window media scrim where controls sit directly over dark media. */
export const MODAL_MEDIA_SCRIM_CLASS = 'bg-black/80'

export const SHEET_SURFACE_CLASS =
  'border-floating-border bg-dialog-surface text-foreground shadow-floating'

export const MODAL_SURFACE_CLASS = `rounded-2xl border ${SHEET_SURFACE_CLASS}`
