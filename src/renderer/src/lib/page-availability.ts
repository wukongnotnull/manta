const artifactsDevOnly = true
const automationsDevOnly = true

export const artifactsPageEnabled = !artifactsDevOnly || import.meta.env.DEV
export const automationsPageEnabled = !automationsDevOnly || import.meta.env.DEV

export function isDevelopmentPage(view: string): boolean {
  return (
    (view === 'artifacts' && artifactsDevOnly) || (view === 'automations' && automationsDevOnly)
  )
}

export function isPageAvailable(view: string): boolean {
  return import.meta.env.DEV || !isDevelopmentPage(view)
}
