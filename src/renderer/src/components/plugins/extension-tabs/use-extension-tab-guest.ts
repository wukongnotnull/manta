import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ExtensionTabBinding } from '../../../../../shared/plugins/frames/extension-tab'
import type { PluginFrameGuest } from '../../../../../shared/plugins/frames/plugin-frame-bridge'
import type { ActivePluginPanel } from '@/store/plugins/catalog/plugin-contribution-catalog'
import { recordExtensionTabFailure } from '../state/extension-tab-diagnostics'
import { currentPluginFrameTheme } from '../frames/plugin-panel-design-token-css'
import { usablePluginFrameGuest } from '../frames/plugin-frame-element'
import { notePluginFrameIsolation } from '@/store/plugins/frames/plugin-frame-isolation'

export type TabFailure =
  | 'TAB_LOAD_ERROR'
  | 'TAB_LOAD_TIMEOUT'
  | 'TAB_UNRESPONSIVE'
  | 'TAB_ISOLATION_REQUIRED'
  | 'TAB_RENDER_ERROR'
  | 'TAB_CRASH_LIMIT'

type Entry = {
  revision: number
  guest: PluginFrameGuest
  sessionToken: string
  components: boolean
}
type GuestState = { entry?: Entry; failure?: TabFailure }

export function useExtensionTabGuest(
  panel: ActivePluginPanel,
  binding: ExtensionTabBinding,
  visible: boolean
) {
  const [state, setState] = useState<GuestState>({})
  const lifecycle = useRef<{
    fail: (code: TabFailure) => void
    gone: () => void
    reveal: () => void
  } | null>(null)
  const visibility = useRef(visible)
  const { executionHostId, instanceId, worktreeId, sessionKey } = binding
  const { pluginKey: extensionKey, id } = panel
  useLayoutEffect(() => {
    visibility.current = visible
    if (visible) {
      lifecycle.current?.reveal()
    }
  }, [visible])
  useLayoutEffect(() => {
    const token = state.entry?.sessionToken
    if (token) {
      void window.api.plugins.setExtensionTabVisible?.(token, visible).catch(() => undefined)
    }
  }, [state.entry?.sessionToken, visible])
  useEffect(() => {
    const api = window.api?.plugins
    let disposed = false
    const counters = { generation: 0, revision: 0 }
    let deferred = false
    let stopped = false
    let current: Entry | undefined
    const crashes: number[] = []
    function release(token?: string): void {
      if (token) {
        void api?.releaseExtensionTab?.(token).catch(() => undefined)
      }
    }
    function detach(): void {
      counters.generation += 1
      release(current?.sessionToken)
      current = undefined
    }
    function fail(failure: TabFailure): void {
      if (disposed || stopped) {
        return
      }
      recordExtensionTabFailure(extensionKey, id, failure)
      detach()
      stopped = true
      deferred = !visibility.current && failure !== 'TAB_CRASH_LIMIT'
      setState({ failure })
    }
    async function load(): Promise<void> {
      if (disposed || stopped) {
        return
      }
      if (!current && !visibility.current) {
        deferred = true
        return
      }
      if (!api?.setExtensionTabVisible || !api.releaseExtensionTab || !api.readPanelEntry) {
        fail('TAB_ISOLATION_REQUIRED')
        return
      }
      const request = ++counters.generation
      let readFailure: TabFailure = 'TAB_LOAD_ERROR'
      const result = await api
        .readPanelEntry({
          pluginKey: extensionKey,
          panelId: id,
          theme: currentPluginFrameTheme(),
          extensionTab: { executionHostId, instanceId, sessionKey, worktreeId }
        })
        .catch((error: unknown) => {
          // Electron prefixes the error message with the IPC method.
          if (error instanceof Error && error.message.endsWith('TAB_ISOLATION_REQUIRED')) {
            readFailure = 'TAB_ISOLATION_REQUIRED'
          }
          return null
        })
      if (disposed || request !== counters.generation) {
        if (current?.sessionToken !== result?.sessionToken) {
          release(result?.sessionToken)
        }
        return
      }
      if (!result) {
        fail(readFailure)
        return
      }
      const guest = usablePluginFrameGuest(result.guest)
      if (!guest) {
        release(result.sessionToken)
        fail('TAB_ISOLATION_REQUIRED')
        return
      }
      notePluginFrameIsolation(true)
      if (current?.sessionToken === result.sessionToken && current.guest.url === guest.url) {
        return
      }
      if (current?.sessionToken !== result.sessionToken) {
        release(current?.sessionToken)
      }
      if (!visibility.current) {
        release(result.sessionToken)
        current = undefined
        deferred = true
        setState({})
        return
      }
      current = {
        revision: ++counters.revision,
        guest,
        sessionToken: result.sessionToken,
        components: result.ui === 'components'
      }
      setState({ entry: current })
    }
    // Catalog changes may share a token. Serialize reads so stale results never release a successor.
    let reads = Promise.resolve()
    function refresh(): void {
      reads = reads.then(load)
    }
    lifecycle.current = {
      fail,
      reveal() {
        if (!deferred) {
          return
        }
        deferred = false
        stopped = false
        setState({})
        refresh()
      },
      gone() {
        if (!current) {
          return
        }
        const now = Date.now()
        while (crashes.length && now - crashes[0] >= 60_000) {
          crashes.shift()
        }
        crashes.push(now)
        if (crashes.length > 3) {
          fail('TAB_CRASH_LIMIT')
          return
        }
        detach()
        setState({})
        deferred = !visibility.current
        if (!deferred) {
          refresh()
        }
      }
    }
    refresh()
    const unsubscribe = api?.onChanged?.(refresh)
    return () => {
      disposed = true
      lifecycle.current = null
      unsubscribe?.()
      detach()
    }
  }, [extensionKey, id, instanceId, sessionKey, worktreeId, executionHostId])
  const fail = useCallback((code: TabFailure) => lifecycle.current?.fail(code), [])
  const onGuestGone = useCallback(() => lifecycle.current?.gone(), [])
  const onUnresponsive = useCallback(() => fail('TAB_UNRESPONSIVE'), [fail])
  const onFailure = useCallback(() => fail('TAB_LOAD_ERROR'), [fail])
  return { ...state, fail, onGuestGone, onUnresponsive, onFailure }
}
