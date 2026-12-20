import type { ProviderAccountStatusBarVisibilitySource } from '../../providers/accounts/provider-account-services'
import {
  focusedFullWindow,
  fullAppWindows,
  onAppWindowsChanged,
  type AppWindowEntry,
  type AppWindowKind
} from '../app-window-registry'
import { appWindowList } from './app-window-list-coordinator'
import type { WindowListUIStore } from './window-list-metadata'

/** Only main, project, and bot windows render the status bar; workspace and tab windows omit it. */
export function windowSupportsStatusBar(kind: AppWindowKind): boolean {
  return kind === 'main' || kind === 'project' || kind === 'bot'
}

/** Main and project windows always expose the sidebar footer agent usage surface. */
export function windowSupportsSidebarUsage(kind: AppWindowKind): boolean {
  return kind === 'main' || kind === 'project'
}

/** Focused full window's effective status bar visibility for the native Appearance menu checkbox. */
export function isFocusedWindowStatusBarVisible(
  mainStatusBarVisible: boolean,
  windowUIStore: Pick<WindowListUIStore, 'get'> = appWindowList.ui
): boolean {
  const focusedKey = focusedFullWindow()?.windowKey
  const focusedStatusBar = focusedKey ? windowUIStore.get(focusedKey)?.statusBarVisible : undefined
  return (focusedStatusBar ?? mainStatusBarVisible) !== false
}

/** True while any live window that can render a status bar has it visible. */
export function isAnyWindowStatusBarVisible(
  mainStatusBarVisible: boolean,
  deps?: {
    fullWindows?: () => readonly AppWindowEntry[]
    windowUIStore?: Pick<WindowListUIStore, 'get'>
  }
): boolean {
  const getWindows = deps?.fullWindows ?? fullAppWindows
  const windowUIStore = deps?.windowUIStore ?? appWindowList.ui
  const liveFull = getWindows().filter((entry) => !entry.window.isDestroyed())
  if (liveFull.length === 0) {
    return mainStatusBarVisible
  }
  for (const entry of liveFull) {
    if (!windowSupportsStatusBar(entry.kind)) {
      continue
    }
    if (entry.kind === 'main') {
      if (mainStatusBarVisible) {
        return true
      }
      continue
    }
    if ((windowUIStore.get(entry.windowKey)?.statusBarVisible ?? mainStatusBarVisible) !== false) {
      return true
    }
  }
  return false
}

/** Desktop source keeping provider usage polling active while any open full window shows the status bar. */
export function createDesktopStatusBarVisibilitySource(
  windowUIStore: Pick<WindowListUIStore, 'get' | 'onChanged'> = appWindowList.ui
): ProviderAccountStatusBarVisibilitySource {
  return {
    isAnyVisible: (mainStatusBarVisible) =>
      isAnyWindowStatusBarVisible(mainStatusBarVisible, { windowUIStore }),
    onChanged: (listener) => {
      const unsubscribeWindows = onAppWindowsChanged((event) => {
        if (windowSupportsStatusBar(event.entry.kind)) {
          listener()
        }
      })
      const unsubscribeUI = windowUIStore.onChanged(() => {
        listener()
      })
      return () => {
        unsubscribeWindows()
        unsubscribeUI()
      }
    }
  }
}

/** True while any live desktop window exposes a usage surface (sidebar usage popover or status bar). */
export function isAnyWindowUsageSurfaceVisible(
  mainStatusBarVisible: boolean,
  deps?: {
    fullWindows?: () => readonly AppWindowEntry[]
    windowUIStore?: Pick<WindowListUIStore, 'get'>
  }
): boolean {
  if (isAnyWindowStatusBarVisible(mainStatusBarVisible, deps)) {
    return true
  }
  const getWindows = deps?.fullWindows ?? fullAppWindows
  const liveFull = getWindows().filter((entry) => !entry.window.isDestroyed())
  // Before the first full window mounts, keep polling active for Manta's main sidebar usage button.
  if (liveFull.length === 0) {
    return true
  }
  return liveFull.some((entry) => windowSupportsSidebarUsage(entry.kind))
}

/** Desktop source keeping provider usage polling active whenever a sidebar usage surface or status bar is live. */
export function createDesktopUsageSurfaceVisibilitySource(
  windowUIStore: Pick<WindowListUIStore, 'get' | 'onChanged'> = appWindowList.ui
): ProviderAccountStatusBarVisibilitySource {
  return {
    isAnyVisible: (mainStatusBarVisible) =>
      isAnyWindowUsageSurfaceVisible(mainStatusBarVisible, { windowUIStore }),
    onChanged: (listener) => {
      const unsubscribeWindows = onAppWindowsChanged((event) => {
        if (
          windowSupportsStatusBar(event.entry.kind) ||
          windowSupportsSidebarUsage(event.entry.kind)
        ) {
          listener()
        }
      })
      const unsubscribeUI = windowUIStore.onChanged(() => {
        listener()
      })
      return () => {
        unsubscribeWindows()
        unsubscribeUI()
      }
    }
  }
}
