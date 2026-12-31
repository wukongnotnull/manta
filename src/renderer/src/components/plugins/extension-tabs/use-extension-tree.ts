import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PluginDeclarativeNode } from '../../../../../shared/plugins/declarative/plugin-declarative-catalog'
import { PLUGIN_DECLARATIVE_MESSAGES } from '../../../../../shared/plugins/declarative/plugin-declarative-message-names'
import {
  parsePluginDeclarativeRender,
  pluginDeclarativeErrorPayloadSchema,
  pluginDeclarativeRenderIdentity,
  type PluginDeclarativeAckPayload
} from '../../../../../shared/plugins/declarative/plugin-declarative-messages'
import { sliceAtCodeUnitLimit } from '../../../../../shared/text/surrogate-safe-text-slice'
import { translate } from '@/i18n/i18n'
import type { PluginFrameDeclarativeChannel } from '../frames/plugin-frame-host'
import { createExtensionGestureStability, EXTENSION_SETTLE_MS } from './extension-gesture-stability'
import { createPluginDeclarativeGestureGeometry } from '@/components/plugins/declarative/plugin-declarative-gesture-geometry'
import type { PluginDeclarativePress } from '@/components/plugins/declarative/PluginDeclarativeControls'

export const EXTENSION_PRESS_GRANT_MS = 1_000
export const EXTENSION_ERROR_MAX_CHARS = 300

const MIN_RENDER_RETRY_MS = 100

const systemNow = (): number => Date.now()

type RenderedTree = { document: string; revision: number; tree: PluginDeclarativeNode | null }
export type ExtensionIssue = { source: 'extension' | 'host' | 'load'; message: string }

function invalidTreeMessage(): string {
  return translate(
    'extensionTabs.frame.invalidTree',
    'Manta cannot display the layout sent by this extension.'
  )
}

function clamp(message: string): string {
  const flat = message.replace(/\s+/g, ' ').trim()
  return flat.length > EXTENSION_ERROR_MAX_CHARS
    ? `${sliceAtCodeUnitLimit(flat, EXTENSION_ERROR_MAX_CHARS - 1)}…`
    : flat
}

export function useExtensionTree(
  sendToGuest: (event: string, payload: unknown) => void,
  options: {
    onGuestEvent?: (event: string, payload: unknown) => void
    now?: () => number
  } = {}
) {
  const now = options.now ?? systemNow
  const [rendered, setRendered] = useState<RenderedTree | null>(null)
  const [issue, setIssue] = useState<ExtensionIssue | null>(null)
  const [reloads, setReloads] = useState(0)
  const loadingRef = useRef(true)
  const lastDocumentRef = useRef<string | null>(null)
  const pendingRef = useRef<{ payload: unknown } | null>(null)
  const frameRef = useRef<number | null>(null)
  const shownRef = useRef<{ document: string | null; revision: number }>({
    document: null,
    revision: -1
  })
  const pressedAtRef = useRef(Number.NEGATIVE_INFINITY)
  const warnedRef = useRef(new Set<string>())
  const sendRef = useRef(sendToGuest)
  const guestEventRef = useRef(options.onGuestEvent)
  useLayoutEffect(() => {
    sendRef.current = sendToGuest
    guestEventRef.current = options.onGuestEvent
  })
  const controls = useMemo(() => createExtensionGestureStability(), [])
  const gestures = useMemo(() => createPluginDeclarativeGestureGeometry(now), [now])
  useEffect(
    () => () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current)
      }
    },
    []
  )
  const channel = useMemo<PluginFrameDeclarativeChannel>(() => {
    const ack = (payload: PluginDeclarativeAckPayload): void =>
      sendRef.current(PLUGIN_DECLARATIVE_MESSAGES.ack, payload)
    const report = (next: ExtensionIssue): void =>
      setIssue((previous) =>
        previous?.source === next.source && previous.message === next.message ? previous : next
      )
    const flush = (): void => {
      frameRef.current = null
      const pending = pendingRef.current
      pendingRef.current = null
      if (!pending) {
        return
      }
      const parsed = parsePluginDeclarativeRender(pending.payload)
      if (!parsed.ok) {
        if (parsed.document !== null && parsed.revision !== null) {
          ack({ document: parsed.document, revision: parsed.revision, accepted: false })
        }
        console.warn(`[extension] declarative render refused: ${parsed.error}`)
        report({ source: 'host', message: invalidTreeMessage() })
        return
      }
      const shown = shownRef.current
      if (parsed.document === shown.document && parsed.revision < shown.revision) {
        return
      }
      for (const warning of parsed.warnings) {
        if (!warnedRef.current.has(warning)) {
          warnedRef.current.add(warning)
          console.warn(`[extension] ${warning}`)
        }
      }
      shownRef.current = { document: parsed.document, revision: parsed.revision }
      loadingRef.current = false
      if (lastDocumentRef.current !== null && lastDocumentRef.current !== parsed.document) {
        setReloads((count) => count + 1)
      }
      lastDocumentRef.current = parsed.document
      controls.observe(parsed.tree, now())
      setRendered({ document: parsed.document, revision: parsed.revision, tree: parsed.tree })
      setIssue(null)
      ack({ document: parsed.document, revision: parsed.revision, accepted: true })
    }
    return {
      onRender: (payload) => {
        pendingRef.current = { payload }
        if (frameRef.current == null) {
          frameRef.current = requestAnimationFrame(flush)
        }
      },
      onRefused: (message, retryAfterMs) => {
        const payload: unknown =
          typeof message === 'object' && message !== null && 'payload' in message
            ? message.payload
            : undefined
        const identity = pluginDeclarativeRenderIdentity(payload)
        if (identity !== null) {
          ack(
            retryAfterMs === null
              ? { ...identity, accepted: false }
              : {
                  ...identity,
                  accepted: false,
                  retryAfterMs: Math.min(
                    60_000,
                    Math.max(MIN_RENDER_RETRY_MS, Math.ceil(retryAfterMs))
                  )
                }
          )
        }
        if (retryAfterMs === null) {
          report({ source: 'host', message: invalidTreeMessage() })
        }
      },
      onGuestEvent: (event, payload) => guestEventRef.current?.(event, payload),
      onError: (payload) => {
        const parsed = pluginDeclarativeErrorPayloadSchema.safeParse(payload)
        report(
          parsed.success
            ? {
                source: loadingRef.current ? 'load' : 'extension',
                message: clamp(parsed.data.message)
              }
            : { source: 'host', message: invalidTreeMessage() }
        )
      }
    }
  }, [controls, now])
  const presses = useMemo(() => {
    const isSettled = (gestureId: string): boolean => {
      const at = now()
      gestures.sample(at)
      return (
        controls.isSettled(gestureId, at) && gestures.isSettled(gestureId, at, EXTENSION_SETTLE_MS)
      )
    }
    return {
      isSettled,
      admit: (press: PluginDeclarativePress): boolean => {
        const settled = isSettled(press.gestureId)
        if (settled && press.grants) {
          pressedAtRef.current = now()
        }
        return settled || press.control !== 'Link'
      },
      consume: (): boolean => {
        const granted = now() - pressedAtRef.current < EXTENSION_PRESS_GRANT_MS
        pressedAtRef.current = Number.NEGATIVE_INFINITY
        return granted
      },
      resetDocument: (): void => {
        pendingRef.current = null
        shownRef.current = { document: null, revision: -1 }
        loadingRef.current = true
        controls.observe(null, now())
        warnedRef.current.clear()
        pressedAtRef.current = Number.NEGATIVE_INFINITY
      }
    }
  }, [controls, gestures, now])
  return {
    rendered,
    issue,
    reloads,
    dismissIssue: () => setIssue(null),
    channel,
    gestures,
    admitPress: presses.admit,
    consumePress: presses.consume,
    isGestureSettled: presses.isSettled,
    resetDocument: presses.resetDocument
  }
}
