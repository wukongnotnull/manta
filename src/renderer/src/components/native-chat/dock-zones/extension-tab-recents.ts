import { useSyncExternalStore } from 'react'
import { isPluginPanelTabKey } from '../../../../../shared/plugins/frames/plugin-tab-key'

export const EXTENSION_TAB_SHORTLIST = 5
const KEY = 'manta.extensionTabs.recent'
const EMPTY: readonly string[] = []
let recent: readonly string[] | null = null
const subscribers = new Set<() => void>()

function readRecent(): readonly string[] {
  if (recent) {
    return recent
  }
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    recent = Array.isArray(value)
      ? [
          ...new Set(
            value.filter((id): id is string => typeof id === 'string' && isPluginPanelTabKey(id))
          )
        ].slice(0, EXTENSION_TAB_SHORTLIST)
      : EMPTY
  } catch {
    recent = EMPTY
  }
  return recent
}

export function recordExtensionTabOpen(tabKey: string): void {
  if (!isPluginPanelTabKey(tabKey) || readRecent()[0] === tabKey) {
    return
  }
  recent = [tabKey, ...readRecent().filter((entry) => entry !== tabKey)].slice(
    0,
    EXTENSION_TAB_SHORTLIST
  )
  try {
    localStorage.setItem(KEY, JSON.stringify(recent))
  } catch {
    // Keep the current window's order if storage is unavailable.
  }
  for (const notify of subscribers) {
    notify()
  }
}

function refreshFromOtherWindow(event: StorageEvent): void {
  if (event.key === KEY || event.key === null) {
    recent = null
    for (const notify of subscribers) {
      notify()
    }
  }
}

function subscribe(notify: () => void): () => void {
  if (!subscribers.size) {
    window.addEventListener('storage', refreshFromOtherWindow)
  }
  subscribers.add(notify)
  return () => {
    subscribers.delete(notify)
    if (!subscribers.size) {
      window.removeEventListener('storage', refreshFromOtherWindow)
      recent = null
    }
  }
}

export function useRecentExtensionTabs(): readonly string[] {
  return useSyncExternalStore(subscribe, readRecent, () => EMPTY)
}
