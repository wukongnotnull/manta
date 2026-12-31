export const artifactsPageEnabled = import.meta.env.DEV
export const automationsPageEnabled = import.meta.env.DEV

export function isPageAvailable(view: string): boolean {
  if (view === 'artifacts') {
    return artifactsPageEnabled
  }
  if (view === 'automations') {
    return automationsPageEnabled
  }
  return true
}
