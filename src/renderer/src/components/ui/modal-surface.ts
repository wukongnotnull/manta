/** Canonical flat scrim shared by Settings, Dialog, CommandDialog, Sheet, and Onboarding. */
export const MODAL_SCRIM_CLASS = 'bg-black/45'

/** Full-window media scrim where controls sit directly over dark media. */
export const MODAL_MEDIA_SCRIM_CLASS = 'bg-black/80'

/** Canonical modal card surface matching Settings and Edit sidebar: solid dialog surface, 16px radius, floating border, and elevation. */
export const MODAL_SURFACE_CLASS =
  'rounded-2xl border border-floating-border bg-dialog-surface text-foreground shadow-[0_24px_72px_rgba(0,0,0,0.24)] dark:shadow-[0_28px_84px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.1)]'

/** Edge-anchored sheet panel surface sharing the canonical modal border, background, and elevation. */
export const SHEET_SURFACE_CLASS =
  'border-floating-border bg-dialog-surface text-foreground shadow-[0_24px_72px_rgba(0,0,0,0.24)] dark:shadow-[0_28px_84px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.1)]'
