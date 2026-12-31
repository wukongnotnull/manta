import React, { useCallback, useLayoutEffect, useRef } from 'react'
import { PLUGIN_DECLARATIVE_MESSAGES } from '../../../../../shared/plugins/declarative/plugin-declarative-message-names'
import type { PluginFrameGuest } from '../../../../../shared/plugins/frames/plugin-frame-bridge'
import { pluginEvent } from '../../../../../shared/plugins/frames/plugin-protocol'
import { PLUGIN_FRAME_USER_METHODS } from '../../../../../shared/plugins/workers/plugin-host-api'
import type { PluginLinkClick } from '../../../../../shared/plugins/view/plugin-view-protocol'
import { PluginDeclarativeView } from '@/components/plugins/declarative/PluginDeclarativeView'
import type { PluginDeclarativeEmit } from '@/components/plugins/declarative/PluginDeclarativeControls'
import { callPanelActionViaPreload } from '../frames/plugin-frame-host'
import {
  PluginFrameView,
  pluginFrameWindowOf,
  type PluginFrameElement
} from '../frames/plugin-frame-element'
import { usePluginFrameHost } from '../frames/use-plugin-frame-host'
import { useExtensionTree } from './use-extension-tree'
import { useExtensionState } from './use-extension-state'
import { useReportDeclarativePanelDraw } from './extension-tab-draw'
import { useExtensionImages } from './use-extension-images'
import { usePluginPanelActDriver } from '../../right-sidebar/plugin-panels/health/plugin-panel-act-driver'
import { ExtensionIssueNotice, ExtensionReloadedNotice } from './ExtensionComponentsNotices'

type ExtensionComponentsProps = {
  tabKey: string
  panelId: string
  worktreeId: string | null
  visible: boolean
  title: string
  guest: PluginFrameGuest
  frameKey: string
  sessionToken: string | null
  onUnresponsive: () => void
  onGuestGone: () => void
  renderError: React.ReactNode
  hotReload?: boolean
}

export function ExtensionComponents({
  tabKey,
  panelId,
  worktreeId,
  visible,
  title,
  guest,
  frameKey,
  sessionToken,
  onUnresponsive,
  onGuestGone,
  renderError,
  hotReload = false
}: ExtensionComponentsProps): React.JSX.Element {
  const frameRef = useRef<PluginFrameElement | null>(null)
  const sendToGuest = useCallback((event: string, payload: unknown) => {
    pluginFrameWindowOf(frameRef.current)?.postMessage(pluginEvent(event, payload), '*')
  }, [])
  const state = useExtensionState({
    panelId,
    sessionToken,
    visible,
    workspace: worktreeId,
    sendToGuest,
    hotReload
  })
  const {
    rendered,
    issue,
    reloads,
    dismissIssue,
    channel,
    gestures,
    admitPress,
    consumePress,
    isGestureSettled,
    resetDocument
  } = useExtensionTree(sendToGuest, {
    onGuestEvent: (event, payload) => state.onGuestEvent(event, payload)
  })
  useLayoutEffect(() => {
    resetDocument()
    const frame = frameRef.current
    frame?.addEventListener('did-start-loading', resetDocument)
    return () => frame?.removeEventListener('did-start-loading', resetDocument)
  }, [frameKey, resetDocument])
  const loadImage = useExtensionImages(sessionToken)
  const sessionTokenRef = useRef(sessionToken)
  useLayoutEffect(() => {
    sessionTokenRef.current = sessionToken
  })
  useReportDeclarativePanelDraw(tabKey, guest.url, rendered?.document ?? null, issue)
  const shownDocument = rendered?.document ?? ''
  const revision = rendered?.revision ?? 0
  const onEvent = useCallback<PluginDeclarativeEmit>(
    (callback, args, emitOptions = {}) => {
      if (!visible || (emitOptions.press && !admitPress(emitOptions.press))) {
        return
      }
      sendToGuest(PLUGIN_DECLARATIVE_MESSAGES.event, {
        document: shownDocument,
        revision,
        callback,
        args,
        ...(emitOptions.edit === undefined ? {} : { edit: emitOptions.edit })
      })
    },
    [admitPress, revision, sendToGuest, shownDocument, visible]
  )
  const { viewEpoch, trackHostCall } = usePluginPanelActDriver({
    tabKey,
    tree: rendered?.tree ?? null,
    document: rendered?.document ?? null,
    send: onEvent,
    sendToGuest
  })
  usePluginFrameHost({
    surface: 'panel',
    visible,
    extensionTabId: panelId,
    frameRef,
    frameKey,
    sessionToken,
    declarative: channel,
    consumeHostActivation: consumePress,
    trackHostCall,
    onUnresponsive,
    onGuestGone
  })
  const onOpenLink = (href: string, gestureId: string, click: PluginLinkClick): void => {
    const token = sessionTokenRef.current
    if (visible && token && isGestureSettled(gestureId)) {
      void callPanelActionViaPreload({
        sessionToken: token,
        action: PLUGIN_FRAME_USER_METHODS.openExternal,
        params: { url: href },
        click: { metaKey: click.metaKey, ctrlKey: click.ctrlKey, shiftKey: click.shiftKey }
      })
    }
  }
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <PluginFrameView
        key={frameKey}
        frameRef={frameRef}
        guest={guest}
        hidden
        name=""
        srcDoc=""
        onLoad={() => {}}
        title={title}
      />
      {issue && !rendered ? (
        renderError
      ) : issue ? (
        <ExtensionIssueNotice
          issue={issue}
          title={title}
          showingLastGood={rendered !== null}
          onDismiss={dismissIssue}
        />
      ) : null}
      {reloads > 0 ? <ExtensionReloadedNotice key={reloads} /> : null}
      <PluginDeclarativeView
        key={`${shownDocument}:${viewEpoch}`}
        tree={rendered?.tree ?? null}
        onEvent={onEvent}
        onOpenLink={onOpenLink}
        onLoadImage={loadImage}
        gestures={gestures}
      />
    </div>
  )
}
