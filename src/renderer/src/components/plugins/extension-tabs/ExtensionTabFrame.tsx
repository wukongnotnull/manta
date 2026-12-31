import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Warning } from '@phosphor-icons/react'
import { RecoverableRenderErrorBoundary } from '@/components/error-boundaries/RecoverableRenderErrorBoundary'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import type { ActivePluginPanel } from '@/store/plugins/catalog/plugin-contribution-catalog'
import type { ExtensionTabBinding } from '../../../../../shared/plugins/frames/extension-tab'
import type { PluginFrameGuest } from '../../../../../shared/plugins/frames/plugin-frame-bridge'
import { recordExtensionTabFailure } from '../state/extension-tab-diagnostics'
import { reportPluginPanelDraw } from '../../right-sidebar/plugin-panels/health/plugin-panel-draw-status'
import {
  PluginFrameView,
  refuseFocusWhile,
  type PluginFrameElement
} from '../frames/plugin-frame-element'
import { usePluginFrameHost } from '../frames/use-plugin-frame-host'
import { ExtensionComponents } from './ExtensionComponents'
import {
  extensionTabDrawKey,
  useExtensionTabDraw,
  useReportHtmlTabDraw
} from './extension-tab-draw'
import { useExtensionTabGuest, type TabFailure } from './use-extension-tab-guest'

type FrameProps = ExtensionTabBinding & {
  panel: ActivePluginPanel
  visible: boolean
  onReload: () => void
}

export function ExtensionTabFrame(props: FrameProps): React.JSX.Element {
  const { panel, sessionKey, instanceId, visible, onReload } = props
  const drawKey = extensionTabDrawKey(sessionKey, panel.tabKey)
  const container = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = container.current
    if (!element || visible) {
      return
    }
    const active = document.activeElement
    if (active instanceof HTMLElement && element.contains(active)) {
      active.blur()
    }
    return refuseFocusWhile(element, () => true)
  }, [visible])
  return (
    <div
      ref={container}
      data-extension-tab-surface={drawKey}
      inert={!visible}
      className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
    >
      <RecoverableRenderErrorBoundary
        boundaryId="extension.tab"
        surface="workspace-shell"
        reportAsCrash={false}
        resetKey={instanceId}
        fallback={() => (
          <FailureNotice
            drawKey={drawKey}
            code="TAB_RENDER_ERROR"
            panel={panel}
            onReload={onReload}
          />
        )}
      >
        <ExtensionContent
          key={JSON.stringify([instanceId, sessionKey, props.worktreeId, props.executionHostId])}
          {...props}
          drawKey={drawKey}
        />
      </RecoverableRenderErrorBoundary>
    </div>
  )
}

function ExtensionContent(props: FrameProps & { drawKey: string }): React.JSX.Element {
  const t = useTranslate()
  const { panel, visible, instanceId, worktreeId, drawKey, onReload } = props
  const { entry, failure, fail, onGuestGone, onFailure, onUnresponsive } = useExtensionTabGuest(
    panel,
    props,
    visible
  )
  const draw = useExtensionTabDraw(drawKey)
  const waiting = visible && !failure && !draw?.drawn && !draw?.failure
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!waiting) {
      return
    }
    const hint = setTimeout(() => setLoading(true), 300)
    const timeout = setTimeout(() => fail('TAB_LOAD_TIMEOUT'), 15_000)
    return () => {
      clearTimeout(hint)
      clearTimeout(timeout)
      setLoading(false)
    }
  }, [waiting, fail])
  if (failure) {
    return <FailureNotice drawKey={drawKey} code={failure} panel={panel} onReload={onReload} />
  }
  const frameKey = `${instanceId}:${entry?.revision ?? 0}`
  const common = {
    panelId: panel.id,
    title: panel.title,
    frameKey,
    visible,
    onUnresponsive,
    onGuestGone
  }
  return (
    <>
      {entry &&
        (entry.components ? (
          <ExtensionComponents
            key={entry.guest.dev ? instanceId : frameKey}
            {...common}
            guest={entry.guest}
            sessionToken={entry.sessionToken}
            tabKey={drawKey}
            worktreeId={worktreeId}
            hotReload={entry.guest.dev === true}
            renderError={
              <FailureNotice code="TAB_RENDER_ERROR" panel={panel} onReload={onReload} />
            }
          />
        ) : (
          <HtmlExtensionTab
            key={frameKey}
            {...common}
            guest={entry.guest}
            sessionToken={entry.sessionToken}
            drawKey={drawKey}
            onFailure={onFailure}
          />
        ))}
      {waiting && loading && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-muted-foreground"
        >
          {t('extensionTabs.frame.loading', 'Loading extension tab…')}
        </div>
      )}
    </>
  )
}

function HtmlExtensionTab({
  panelId,
  title,
  frameKey,
  visible,
  guest,
  sessionToken,
  drawKey,
  onUnresponsive,
  onGuestGone,
  onFailure
}: {
  panelId: string
  title: string
  frameKey: string
  visible: boolean
  guest: PluginFrameGuest
  sessionToken: string
  drawKey: string
  onUnresponsive: () => void
  onGuestGone: () => void
  onFailure: () => void
}): React.JSX.Element {
  const frameRef = useRef<PluginFrameElement | null>(null)
  const { onFrameLoad } = usePluginFrameHost({
    surface: 'panel',
    extensionTabId: panelId,
    frameKey,
    sessionToken,
    visible,
    onUnresponsive,
    onGuestGone,
    frameRef
  })
  useReportHtmlTabDraw(drawKey, frameRef, guest.url, onFailure)
  return (
    <PluginFrameView
      frameRef={frameRef}
      guest={guest}
      srcDoc=""
      name=""
      title={title}
      onLoad={onFrameLoad}
    />
  )
}

function FailureNotice({
  drawKey,
  code,
  panel,
  onReload
}: {
  drawKey?: string
  code: TabFailure
  panel: ActivePluginPanel
  onReload: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [copied, setCopied] = useState<boolean | null>(null)
  useEffect(() => {
    if (code === 'TAB_RENDER_ERROR') {
      recordExtensionTabFailure(panel.pluginKey, panel.id, code)
    }
  }, [code, panel.pluginKey, panel.id])
  useLayoutEffect(() => {
    if (!drawKey) {
      return
    }
    reportPluginPanelDraw(drawKey, {
      ui: 'html',
      guestUrl: null,
      drawn: false,
      issue: null,
      failure: code
    })
    return () => reportPluginPanelDraw(drawKey, null)
  }, [drawKey, code])
  const descriptions: Record<TabFailure, string> = {
    TAB_LOAD_ERROR: t('extensionTabs.frame.loadError', 'The extension could not load this tab.'),
    TAB_LOAD_TIMEOUT: t('extensionTabs.frame.timeout', 'The tab took too long to load.'),
    TAB_UNRESPONSIVE: t('extensionTabs.frame.unresponsive', 'The extension stopped responding.'),
    TAB_ISOLATION_REQUIRED: t(
      'extensionTabs.frame.isolation',
      'This tab needs an isolated desktop environment.'
    ),
    TAB_RENDER_ERROR: t('extensionTabs.frame.renderError', 'Manta could not display this tab.'),
    TAB_CRASH_LIMIT: t(
      'extensionTabs.frame.crashLimit',
      'Automatic restarts paused after repeated crashes.'
    )
  }
  const copy = async (): Promise<void> => {
    try {
      await window.api.ui.writeClipboardText(
        JSON.stringify({ code, extension: panel.pluginKey, tab: panel.id })
      )
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div
      role="alert"
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-auto scrollbar-sleek p-4 text-center text-xs text-muted-foreground"
    >
      <Warning className="size-4 shrink-0" />
      <p className="font-medium text-foreground">{panel.title}</p>
      <p>{descriptions[code]}</p>
      <div className="flex flex-wrap justify-center gap-1">
        <Button variant="outline" size="xs" onClick={onReload}>
          {t('extensionTabs.reload', 'Reload tab')}
        </Button>
        <Button variant="ghost" size="xs" onClick={() => appStoreActions.openPluginsPage()}>
          {t('extensionTabs.manage', 'Manage extensions…')}
        </Button>
        <Button variant="ghost" size="xs" onClick={() => void copy()}>
          {copied
            ? t('extensionTabs.frame.copied', 'Copied')
            : t('extensionTabs.frame.copy', 'Copy diagnostics')}
        </Button>
      </div>
      {copied === false && (
        <p>{t('extensionTabs.frame.copyFailed', 'Could not copy diagnostics.')}</p>
      )}
    </div>
  )
}
