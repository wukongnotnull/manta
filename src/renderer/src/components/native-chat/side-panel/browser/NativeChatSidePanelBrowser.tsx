import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Globe } from '@phosphor-icons/react'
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
  selectNativeChatSidePanelBrowser
} from './native-chat-side-panel-browser'
import { NativeChatViewTabContext } from '../../pane/ownership/native-chat-view-memory'
import { DRAFT_EMBEDDED_OWNER_SESSION_KEY } from '../../../../../../shared/native-chat/embedded-owner-session-key'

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
  ownerTabId,
  ownerSessionKey,
  visible
}: {
  worktreeId: string
  ownerTabId: string | null
  ownerSessionKey: string | null
  visible: boolean
}): React.JSX.Element | null {
  const browserTabs = useAppStoreEntry('browserTabsByWorktree', worktreeId)
  const browserTab = useMemo(
    () => selectNativeChatSidePanelBrowser(browserTabs, { ownerTabId, ownerSessionKey }),
    [browserTabs, ownerSessionKey, ownerTabId]
  )
  const [createError, setCreateError] = useState<string | null>(null)
  const t = useTranslate()

  useEffect(() => {
    if (!visible) {
      return
    }
    try {
      ensureNativeChatSidePanelBrowser(worktreeId, { ownerTabId, ownerSessionKey })
      // oxlint-disable-next-line react-doctor/no-adjust-state-on-prop-change -- this effect synchronizes the external browser host; recording its outcome is part of that sync, not derived render state.
      setCreateError(null)
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : String(error))
    }
  }, [browserTab, ownerSessionKey, ownerTabId, visible, worktreeId])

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

type BrowserHost = {
  slot: string
  worktreeId: string
  ownerTabId: string | null
  ownerSessionKey: string | null
}

const browserHostKey = (host: {
  worktreeId: string | null
  ownerTabId: string | null
  ownerSessionKey: string | null
}): string =>
  `${
    host.ownerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY
      ? `${host.ownerSessionKey}:${host.ownerTabId ?? 'tab'}`
      : (host.ownerSessionKey ?? 'draft')
  }:${host.worktreeId}`

const browserHost = (
  worktreeId: string,
  ownerTabId: string | null,
  ownerSessionKey: string | null
): BrowserHost => ({
  slot: browserHostKey({ worktreeId, ownerTabId, ownerSessionKey }),
  worktreeId,
  ownerTabId,
  ownerSessionKey
})

/** Remounting reloads a guest, so each visited session/workspace pair keeps its host for this surface's life. */
export function NativeChatSidePanelBrowser({
  worktreeId,
  visible,
  ownerSessionKey: ownerSessionKeyProp
}: {
  worktreeId: string | null
  visible: boolean
  ownerSessionKey?: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const viewTab = useContext(NativeChatViewTabContext)
  const ownerSessionKey = ownerSessionKeyProp ?? viewTab?.conversation ?? null
  const [browserSlots, setBrowserSlots] = useState<BrowserHost[]>(() =>
    worktreeId ? [browserHost(worktreeId, viewTab?.tabId ?? null, ownerSessionKey)] : []
  )
  const ownerTabId = viewTab?.tabId ?? null
  useEffect(() => {
    if (!worktreeId) {
      return
    }
    const next = browserHost(worktreeId, ownerTabId, ownerSessionKey)
    setBrowserSlots((current) => {
      if (current.some((host) => browserHostKey(host) === browserHostKey(next))) {
        return current
      }
      const promotedDraftIndex = current.findIndex(
        (host) =>
          host.worktreeId === worktreeId &&
          host.ownerTabId === ownerTabId &&
          host.ownerSessionKey === DRAFT_EMBEDDED_OWNER_SESSION_KEY &&
          ownerSessionKey !== DRAFT_EMBEDDED_OWNER_SESSION_KEY
      )
      if (promotedDraftIndex !== -1) {
        const copy = [...current]
        copy[promotedDraftIndex] = { ...next, slot: current[promotedDraftIndex]!.slot }
        return copy
      }
      return [...current, next]
    })
  }, [ownerSessionKey, ownerTabId, worktreeId])

  return (
    <>
      {browserSlots.map((host) => (
        <EmbeddedBrowserHost
          key={host.slot}
          worktreeId={host.worktreeId}
          ownerTabId={host.ownerTabId}
          ownerSessionKey={host.ownerSessionKey}
          visible={
            visible &&
            host.worktreeId === worktreeId &&
            browserHostKey(host) === browserHostKey({ worktreeId, ownerTabId, ownerSessionKey })
          }
        />
      ))}
      {worktreeId ? null : (
        <BrowserEmpty
          title={t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        />
      )}
    </>
  )
}
