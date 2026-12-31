import { lazy, Suspense, useLayoutEffect, useState, useRef } from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { appStoreActions } from '@/store/actions'
import {
  usePluginPanels,
  usePluginPanelsStore,
  type ActivePluginPanel
} from '@/store/plugins/catalog/plugin-contribution-catalog'
import { usePluginViewCaptureStore } from '@/store/plugins/capture/plugin-view-capture'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { openExtensionDetails } from '@/components/plugins/state/extension-detail-request'
import { DOCK_ZONE_IDS, type ChatDockLayout } from './chat-dock-layout-state'
import { registerExtensionTab, reloadExtensionTab } from './extension-tab-actions'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
const Frame = lazy(async () => ({
  default: (await import('../../plugins/extension-tabs/ExtensionTabFrame')).ExtensionTabFrame
}))

type LayerProps = {
  layout: ChatDockLayout
  sessionKey: string
  worktreeId: string | null
}

const hiddenPages = new Map<string, () => void>()
let stopPressureMonitor: (() => void) | undefined
async function checkMemoryPressure(): Promise<void> {
  const oldest = hiddenPages.values().next().value
  if (
    oldest &&
    (await window.api.plugins?.shouldDiscardHiddenExtensionTabs?.().catch(() => false))
  ) {
    if (oldest === hiddenPages.values().next().value) {
      oldest()
    }
  }
}
function useRetainedPage(id: string, visible: boolean, retain: boolean) {
  const [alive, setAlive] = useState(visible)
  useLayoutEffect(() => {
    if (visible || !retain) {
      setAlive(visible)
      return
    }
    if (!alive) {
      return
    }
    const release = () => {
      hiddenPages.delete(id)
      setAlive(false)
    }
    hiddenPages.set(id, release)
    if (hiddenPages.size > 3) {
      hiddenPages.values().next().value?.()
    }
    if (!stopPressureMonitor) {
      stopPressureMonitor = installWindowVisibilityInterval({
        run: () => void checkMemoryPressure(),
        intervalMs: 30_000,
        slowWhileUnfocused: true
      })
    }
    const timer = setTimeout(release, 30 * 60_000)
    return () => {
      clearTimeout(timer)
      hiddenPages.delete(id)
      if (hiddenPages.size === 0) {
        stopPressureMonitor?.()
        stopPressureMonitor = undefined
      }
    }
  }, [visible, retain, alive, id])
  return visible || (retain && alive)
}

function Instance({
  panel,
  sessionKey,
  worktreeId,
  executionHostId,
  visible,
  refresh
}: {
  panel: ActivePluginPanel
  sessionKey: string
  worktreeId: string | null
  executionHostId: string
  visible: boolean
  refresh: () => void
}) {
  const [instanceId] = useState(() => createNonSecureContextUuid())
  const current = useRef(visible)
  useLayoutEffect(() => {
    current.current = visible
  }, [visible])
  useLayoutEffect(
    () =>
      registerExtensionTab(instanceId, {
        sessionKey,
        tabKey: panel.tabKey,
        reload: refresh,
        visible: () => current.current
      }),
    [instanceId, sessionKey, panel.tabKey, refresh]
  )
  return (
    <Suspense fallback={null}>
      <Frame
        panel={panel}
        instanceId={instanceId}
        sessionKey={sessionKey}
        executionHostId={executionHostId}
        worktreeId={worktreeId}
        visible={visible}
        onReload={() => reloadExtensionTab(sessionKey, panel.tabKey)}
      />
    </Suspense>
  )
}

function MissingTab({ id }: { id: string }) {
  const t = useTranslate()
  const status = usePluginPanelsStore((s) => s.fetchStatus)
  const extension = usePluginPanelsStore((s) =>
    s.plugins.find((e) => e.panels.some((p) => p.tabKey === id))
  )
  const loading = status === 'loading' || status === 'idle'
  const failedWorker =
    extension?.status === 'errored' &&
    extension.execution === 'trusted-worker' &&
    !extension.blockedByKillList
  return (
    <div
      role="status"
      className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-sm text-muted-foreground"
    >
      {loading
        ? t('extensionTabs.pending', 'Loading extensions…')
        : extension?.status === 'disabled'
          ? t('extensionTabs.disabled', 'This extension is disabled.')
          : extension?.status === 'pending'
            ? t('extensionTabs.needsReview', 'Review this extension before opening it.')
            : failedWorker
              ? t(
                  'extensionTabs.workerStopped',
                  'The background process stopped. You can restart the extension from its details page.'
                )
              : t('extensionTabs.unavailable', 'This extension tab is unavailable.')}
      {!loading && (
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            failedWorker
              ? openExtensionDetails({ extensionKey: extension.pluginKey, settings: false })
              : appStoreActions.openPluginsPage()
          }
        >
          {failedWorker
            ? t('extensionTabs.details', 'View extension details')
            : t('extensionTabs.manageUnavailable', 'Manage extensions')}
        </Button>
      )}
    </div>
  )
}

function Position({
  layout,
  sessionKey,
  worktreeId,
  tabKey,
  panel,
  executionHostId
}: LayerProps & { tabKey: string; panel?: ActivePluginPanel; executionHostId: string }) {
  const element = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [revision, reload] = useState(0)
  const [refresh] = useState(() => () => reload((n) => n + 1))
  const alive = useRetainedPage(
    JSON.stringify([sessionKey, tabKey]),
    visible,
    !!panel?.retainWhenHidden
  )
  const width = usePluginViewCaptureStore((s) =>
    s.tabKey === JSON.stringify([sessionKey, tabKey]) ? s.panelWidth : null
  )
  useLayoutEffect(() => {
    const target = element.current
    // A restored tab mounts before React attaches the parent surface ref.
    const root = target?.closest<HTMLElement>('[data-chat-dock-surface]')
    const slot = root?.querySelector<HTMLElement>(`[data-extension-anchor="${CSS.escape(tabKey)}"]`)
    if (!root || !target || !slot) {
      setVisible(false)
      return
    }
    const position = () => {
      const rect = slot.getBoundingClientRect()
      const bounds = root.getBoundingClientRect()
      const shown =
        rect.width > 0 &&
        rect.height > 0 &&
        !slot.closest('[hidden],[inert]') &&
        slot.checkVisibility({ visibilityProperty: true })
      setVisible(shown)
      target.hidden = !shown
      if (!shown) {
        return
      }
      const left =
        width === null
          ? rect.left - bounds.left
          : Math.max(0, Math.min(rect.left - bounds.left, bounds.width - width))
      Object.assign(target.style, {
        top: `${rect.top - bounds.top}px`,
        left: `${left}px`,
        width: `${width ?? rect.width}px`,
        height: `${rect.height}px`
      })
    }
    const size = new ResizeObserver(position)
    size.observe(slot)
    size.observe(root)
    const visibility = new MutationObserver(position)
    for (let node: HTMLElement | null = slot; node; node = node.parentElement) {
      visibility.observe(node, {
        attributes: true,
        attributeFilter: ['style', 'class', 'inert', 'hidden']
      })
    }
    position()
    return () => {
      size.disconnect()
      visibility.disconnect()
    }
  }, [layout, tabKey, width])
  return (
    <div
      ref={element}
      role="tabpanel"
      hidden={!visible}
      className="absolute overflow-hidden bg-chat-canvas"
      data-extension-layer={tabKey}
    >
      {panel
        ? alive && (
            <Instance
              key={revision}
              panel={panel}
              worktreeId={worktreeId}
              sessionKey={sessionKey}
              executionHostId={executionHostId}
              visible={visible}
              refresh={refresh}
            />
          )
        : visible && <MissingTab id={tabKey} />}
    </div>
  )
}

// Stable siblings keep Electron guests attached when a tab moves between zones.
export function ExtensionTabLayer(props: LayerProps) {
  const { layout, worktreeId } = props
  const panels = usePluginPanels()
  const executionHostId = useAppStoreFields(workspaceOwnerKeys, (s) =>
    getExecutionHostIdForWorktree(s, worktreeId)
  )
  const keys = DOCK_ZONE_IDS.flatMap(
    (zone) =>
      layout.zones[zone]?.tabs.filter((tab) => tab.kind === 'extension').map((tab) => tab.id) ?? []
  ).sort()
  return (
    <>
      {keys.map((key) => (
        <Position
          key={JSON.stringify([key, worktreeId, executionHostId])}
          {...props}
          tabKey={key}
          executionHostId={executionHostId}
          panel={panels.find((p) => p.tabKey === key)}
        />
      ))}
    </>
  )
}
