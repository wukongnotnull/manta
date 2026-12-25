import { useCallback, useEffect, useMemo, useState } from 'react'
import { Globe } from 'lucide-react'
import BrowserPane from '@/components/browser-pane/assemble-chrome/browser-workspace-pane'
import { BrowserExtensionSidePanelDock } from '@/components/browser-pane/extension-side-panel/BrowserExtensionSidePanelDock'
import { replacePersistentWebview } from '@/components/browser-pane/host-guest/browser-webview-disposal'
import {
  listBrowserPageViewportIdsInSlot,
  registerBrowserOverlaySlotViewport
} from '@/components/browser-pane/host-guest/viewport/browser-page-viewport'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreEntry } from '@/store/use-app-store-keys'
import type { BrowserWorkspace } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import {
  ensureNativeChatSidePanelBrowser,
  isNativeChatSidePanelBrowser
} from './native-chat-side-panel-browser'

function BrowserEmpty({ title, body }: { title: string; body?: string }): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <Globe className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      {body ? <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">{body}</p> : null}
    </div>
  )
}

function EmbeddedBrowserWorkspace({
  browserTab,
  visible
}: {
  browserTab: BrowserWorkspace
  visible: boolean
}): React.JSX.Element {
  // Persistent guests cannot reparent; this slot is their stable home for the workspace host's life.
  const setSlotViewportRef = useCallback(
    (node: HTMLDivElement | null): void => {
      if (!node) {
        const strandedPageIds = listBrowserPageViewportIdsInSlot(browserTab.id)
        registerBrowserOverlaySlotViewport(browserTab.id, null)
        for (const pageId of strandedPageIds) {
          void replacePersistentWebview(pageId)
        }
        return
      }
      registerBrowserOverlaySlotViewport(browserTab.id, node)
    },
    [browserTab.id]
  )

  return (
    <div
      hidden={!visible}
      inert={!visible}
      aria-hidden={!visible}
      data-browser-overlay-tab-id={browserTab.id}
      className="relative flex min-h-0 flex-1 flex-col overflow-clip bg-background"
    >
      <div ref={setSlotViewportRef} className="absolute inset-0 flex min-h-0 flex-col" />
      <BrowserExtensionSidePanelDock workspace={browserTab} isPaintable={visible} />
      <BrowserPane
        browserTab={browserTab}
        isActive={visible}
        isWorktreeActive
        chromeShortcutScope={visible ? 'owned-target-focused' : 'inactive'}
      />
    </div>
  )
}

function EmbeddedBrowserHost({
  worktreeId,
  visible
}: {
  worktreeId: string
  visible: boolean
}): React.JSX.Element | null {
  const browserTabs = useAppStoreEntry('browserTabsByWorktree', worktreeId)
  const browserTab = useMemo(
    () => browserTabs?.find(isNativeChatSidePanelBrowser) ?? null,
    [browserTabs]
  )
  const [createError, setCreateError] = useState<string | null>(null)
  const t = useTranslate()

  useEffect(() => {
    if (!visible || browserTab) {
      return
    }
    try {
      ensureNativeChatSidePanelBrowser(worktreeId)
      // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- this effect synchronizes the external browser host; recording its outcome is part of that sync, not derived render state.
      setCreateError(null)
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : String(error))
    }
  }, [browserTab, visible, worktreeId])

  if (!browserTab) {
    return createError && visible ? (
      <BrowserEmpty
        title={t('components.native-chat.sidePanel.browser', 'Browser')}
        body={createError}
      />
    ) : null
  }
  return <EmbeddedBrowserWorkspace key={browserTab.id} browserTab={browserTab} visible={visible} />
}

/** Remounting reloads a guest, so each visited workspace keeps its host for this surface's life. */
export function NativeChatSidePanelBrowser({
  worktreeId,
  visible
}: {
  worktreeId: string | null
  visible: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [panelWorktreeIds, setPanelWorktreeIds] = useState<string[]>(() =>
    worktreeId ? [worktreeId] : []
  )
  useEffect(() => {
    if (!worktreeId) {
      return
    }
    setPanelWorktreeIds((current) =>
      current.includes(worktreeId) ? current : [...current, worktreeId]
    )
  }, [worktreeId])

  return (
    <>
      {panelWorktreeIds.map((id) => (
        <EmbeddedBrowserHost key={id} worktreeId={id} visible={visible && id === worktreeId} />
      ))}
      {worktreeId ? null : (
        <BrowserEmpty
          title={t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        />
      )}
    </>
  )
}
