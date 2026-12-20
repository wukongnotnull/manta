import { describe, expect, it } from 'vitest'
import type { AppWindowEntry, AppWindowKind } from '../app-window-registry'
import { isAnyWindowUsageSurfaceVisible } from './window-status-bar-visibility'

function fakeWindowEntry(
  kind: AppWindowKind,
  windowKey: string,
  destroyed = false
): AppWindowEntry {
  return {
    kind,
    windowKey,
    trust: 'full',
    restore: 'window-list',
    webContentsId: 1,
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: test double only implements isDestroyed(), the sole method read by isAnyWindowUsageSurfaceVisible.
    window: { isDestroyed: () => destroyed } as AppWindowEntry['window']
  }
}

describe('isAnyWindowUsageSurfaceVisible', () => {
  const emptyUIStore = { get: () => undefined }

  it('stays true for live main or project windows even when statusBarVisible is false', () => {
    expect(
      isAnyWindowUsageSurfaceVisible(false, {
        fullWindows: () => [fakeWindowEntry('main', 'main')],
        windowUIStore: emptyUIStore
      })
    ).toBe(true)

    expect(
      isAnyWindowUsageSurfaceVisible(false, {
        fullWindows: () => [fakeWindowEntry('project', 'project:1')],
        windowUIStore: emptyUIStore
      })
    ).toBe(true)
  })

  it('stays true during startup before any full window is registered', () => {
    expect(
      isAnyWindowUsageSurfaceVisible(false, {
        fullWindows: () => [],
        windowUIStore: emptyUIStore
      })
    ).toBe(true)
  })

  it('returns false when only windows without sidebar usage or status bar remain', () => {
    expect(
      isAnyWindowUsageSurfaceVisible(false, {
        fullWindows: () => [fakeWindowEntry('bot', 'bot:1'), fakeWindowEntry('main', 'main', true)],
        windowUIStore: emptyUIStore
      })
    ).toBe(false)
  })

  it('returns true if a bot window explicitly keeps statusBarVisible true', () => {
    expect(
      isAnyWindowUsageSurfaceVisible(false, {
        fullWindows: () => [fakeWindowEntry('bot', 'bot:1')],
        windowUIStore: {
          get: (key) => (key === 'bot:1' ? { statusBarVisible: true } : undefined)
        }
      })
    ).toBe(true)
  })
})
