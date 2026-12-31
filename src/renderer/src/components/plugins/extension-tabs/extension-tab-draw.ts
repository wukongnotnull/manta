import { useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react'
import {
  pluginPanelDrawStatus,
  reportPluginPanelDraw,
  subscribePluginPanelDraw
} from '../../right-sidebar/plugin-panels/health/plugin-panel-draw-status'
import type { PluginFrameElement } from '../frames/plugin-frame-element'

export function extensionTabDrawKey(sessionKey: string, tabKey: string): string {
  return JSON.stringify([sessionKey, tabKey])
}

export function useExtensionTabDraw(key: string) {
  return useSyncExternalStore(subscribePluginPanelDraw, () => pluginPanelDrawStatus(key))
}

export function useReportDeclarativePanelDraw(
  key: string,
  guestUrl: string,
  document: string | null,
  issue: { message: string } | null
): void {
  // A dev reload may still show the last valid tree until the new guest renders.
  const baseline = useRef({ document, issue })
  const current = useRef({ document, issue })
  const loadFailed = useRef(false)
  useLayoutEffect(() => {
    baseline.current = current.current
    loadFailed.current = false
    return () => reportPluginPanelDraw(key, null)
  }, [key, guestUrl])
  useLayoutEffect(() => {
    current.current = { document, issue }
    const drawn = !!document && document !== baseline.current.document
    const failed = !!issue && issue !== baseline.current.issue
    // Dismissing a dev reload error leaves the last good tree visible.
    loadFailed.current = !drawn && (failed || loadFailed.current)
    reportPluginPanelDraw(key, {
      ui: 'components',
      guestUrl,
      drawn,
      issue: failed ? 'TAB_RENDER_ERROR' : null,
      failure: loadFailed.current ? 'TAB_RENDER_ERROR' : null
    })
  }, [key, guestUrl, document, issue])
}

export function useReportHtmlTabDraw(
  key: string,
  frameRef: RefObject<PluginFrameElement | null>,
  guestUrl: string,
  onFailure: () => void
): void {
  useLayoutEffect(() => {
    const element = frameRef.current
    const report = (drawn: boolean): void => {
      reportPluginPanelDraw(key, { ui: 'html', guestUrl, drawn, issue: null, failure: null })
    }
    const loading = (): void => report(false)
    const loaded = (): void => report(true)
    const failed = (event: Event): void => {
      if ('isMainFrame' in event && !event.isMainFrame) {
        return
      }
      if ('errorCode' in event && event.errorCode === -3) {
        return
      }
      onFailure()
    }
    loading()
    element?.addEventListener('did-start-loading', loading)
    element?.addEventListener('did-finish-load', loaded)
    element?.addEventListener('did-fail-load', failed)
    return () => {
      element?.removeEventListener('did-start-loading', loading)
      element?.removeEventListener('did-finish-load', loaded)
      element?.removeEventListener('did-fail-load', failed)
      reportPluginPanelDraw(key, null)
    }
  }, [frameRef, guestUrl, key, onFailure])
}
