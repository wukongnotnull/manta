import { useCallback, useEffect, useMemo, useRef, useState, type SetStateAction } from 'react'
import { Maximize2, Minimize2, PanelRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { basename } from '@/lib/path'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { relativePathInsideRoot } from '../../../../../shared/file-access/cross-platform-path'
import { useTranslate } from '@/i18n/use-translate'
import {
  NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS,
  openNativeChatSidePanelKind,
  selectNativeChatSidePanelTab,
  type NativeChatSidePanelKind,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'
import {
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel
} from './native-chat-side-panel-kinds'
import { NativeChatSidePanelTabButton } from './NativeChatSidePanelTabButton'
import { SidePanelLauncher } from './NativeChatSidePanelLauncher'
import { NativeChatSidePanelResizer } from './NativeChatSidePanelResizer'
import { NativeChatSidePanelFiles } from './files/NativeChatSidePanelFiles'
import { NativeChatSidePanelChanges } from './changes/NativeChatSidePanelChanges'
import { NativeChatSidePanelBrowser } from './browser/NativeChatSidePanelBrowser'
import { NativeChatSidePanelEmulator } from './emulator/NativeChatSidePanelEmulator'
import { NativeChatSidePanelSideChat } from './side-chat/NativeChatSidePanelSideChat'
import { NativeChatSidePanelBackgroundTasks } from './background-tasks/NativeChatSidePanelBackgroundTasks'
import { NativeChatSidePanelContent } from './NativeChatSidePanelContent'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { closeNativeChatSidePanelBrowsers } from './browser/native-chat-side-panel-browser'
import { NativeChatSidePanelTerminal } from './terminal/NativeChatSidePanelTerminal'
import { useNativeChatSidePanelTabCloseActions } from './use-native-chat-side-panel-tab-close-actions'
import {
  NativeChatSidePanelMarkdown,
  type SidePanelMarkdownTabMeta
} from './markdown/NativeChatSidePanelMarkdown'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useRuntimeHostStatusSelector } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import {
  resolveClientCreationActionPolicy,
  runtimeHostsPagesOnThisDesktop
} from '@/lib/workspace/creation/surface-policy/client-creation-action-policy'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { runtimeEnvironmentIdOrLocalUnlessTwin } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { sharedBotHostFor } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../shared/workspace/identity/floating-workspace-id'

type SetSidePanelState = (action: SetStateAction<NativeChatSidePanelState>) => void

export type SidePanelFilePreview = { path: string; kept: boolean }

export function NativeChatSidePanel({
  state,
  setState,
  worktreeId,
  paneKey,
  backgroundTaskInventory
}: {
  state: NativeChatSidePanelState
  setState: SetSidePanelState
  worktreeId: string | null
  paneKey?: string | null
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
}): React.JSX.Element {
  const t = useTranslate()
  // Per session: the layout is shared, but which file is open belongs to this chat's workspace.
  const [filePreview, setFilePreview] = useState<SidePanelFilePreview | null>(null)
  const [fileDirty, setFileDirty] = useState(false)
  const [markdownTabMeta, setMarkdownTabMeta] = useState<SidePanelMarkdownTabMeta | null>(null)
  const fileRoot = workspaceFileRoot(useWorktreeById(worktreeId))
  const mobileEmulatorEnabled = useAppStoreKey(
    'settings',
    (settings) => settings?.mobileEmulatorEnabled !== false
  )
  const floatingWorkspace = worktreeId === FLOATING_TERMINAL_WORKTREE_ID
  const emulatorEnvironmentId = useAppStoreFields(workspaceOwnerKeys, (state) =>
    floatingWorkspace ? null : runtimeEnvironmentIdOrLocalUnlessTwin(state, worktreeId)
  )
  const emulatorHostStatus = useRuntimeHostStatusSelector(
    emulatorEnvironmentId,
    (entry) => entry?.status ?? null
  )
  const settings = useAppStoreKey('settings')
  const runtimeEnvironments = useAppStoreKey('runtimeEnvironments')
  const emulatorStatusMap = useMemo(
    () =>
      emulatorEnvironmentId === null
        ? new Map<string, { status: typeof emulatorHostStatus }>()
        : new Map([[emulatorEnvironmentId, { status: emulatorHostStatus }]]),
    [emulatorEnvironmentId, emulatorHostStatus]
  )
  const mobileEmulatorCreationEnabled = useMemo(() => {
    if (!worktreeId) {
      return false
    }
    const policy = resolveClientCreationActionPolicy({
      surface: isPairedWebClientWindow() ? 'paired-web' : 'electron',
      runtimeStatus: emulatorHostStatus,
      floatingWorkspace,
      runtimeHostsPagesOnThisDesktop:
        emulatorEnvironmentId !== null &&
        runtimeHostsPagesOnThisDesktop(
          { runtimeEnvironments, settings },
          emulatorEnvironmentId,
          emulatorStatusMap
        ),
      sharedWorkspaceHost:
        emulatorEnvironmentId !== null &&
        sharedBotHostFor({ kind: 'environment', environmentId: emulatorEnvironmentId }) !== null
    })
    return policy['mobile-emulator'].state === 'enabled'
  }, [
    worktreeId,
    floatingWorkspace,
    emulatorEnvironmentId,
    emulatorHostStatus,
    runtimeEnvironments,
    settings,
    emulatorStatusMap
  ])
  const availableKinds = useMemo(
    () =>
      NATIVE_CHAT_SIDE_PANEL_AVAILABLE_KINDS.filter(
        (kind) => kind !== 'emulator' || (mobileEmulatorEnabled && mobileEmulatorCreationEnabled)
      ),
    [mobileEmulatorCreationEnabled, mobileEmulatorEnabled]
  )
  const filesOpen = state.tabs.some((tab) => tab.kind === 'files')
  const markdownOpen = state.tabs.some((tab) => tab.kind === 'markdown')
  const [previewOwner, setPreviewOwner] = useState(worktreeId)
  if (previewOwner !== worktreeId || (!filesOpen && filePreview)) {
    setPreviewOwner(worktreeId)
    setFilePreview(null)
    setFileDirty(false)
  }
  if (!markdownOpen && markdownTabMeta) {
    setMarkdownTabMeta(null)
  }
  const keepFileOpen = useCallback(() => {
    setFilePreview((current) => (current ? { ...current, kept: true } : current))
  }, [])
  const panelRef = useRef<HTMLElement | null>(null)
  const tablistRef = useRef<HTMLDivElement | null>(null)
  const activeTab = state.tabs.find((tab) => tab.id === state.selectedTabId) ?? null
  const activeLabel = activeTab
    ? activeTab.kind === 'files' && filePreview
      ? basename(filePreview.path)
      : activeTab.kind === 'markdown' && markdownTabMeta
        ? markdownTabMeta.title
        : nativeChatSidePanelKindLabel(t, activeTab.kind)
    : null
  const newTabLabel = t('components.native-chat.sidePanel.newTab', 'New tab')
  const hideLabel = t('components.native-chat.sidePanel.hide', 'Hide side panel')
  const expanded = state.expanded
  const expandLabel = expanded
    ? t('components.native-chat.sidePanel.restore', 'Restore side panel')
    : t('components.native-chat.sidePanel.expand', 'Expand side panel')
  const openKind = (kind: NativeChatSidePanelKind): void =>
    setState((current) => openNativeChatSidePanelKind(current, kind))

  const tabCloseActions = useNativeChatSidePanelTabCloseActions(state, setState)

  const browserOpen = state.tabs.some((tab) => tab.kind === 'browser')
  const browserWasOpen = useRef(browserOpen)
  useEffect(() => {
    if (browserWasOpen.current && !browserOpen) {
      closeNativeChatSidePanelBrowsers()
    }
    browserWasOpen.current = browserOpen
  }, [browserOpen])

  useEffect(() => {
    tablistRef.current
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [state.selectedTabId, state.tabs])

  return (
    <aside
      ref={panelRef}
      aria-label={t('components.native-chat.sidePanel.panel', 'Side panel')}
      data-native-chat-side-panel=""
      data-expanded={expanded ? 'true' : undefined}
      className="relative flex min-h-0 min-w-0 flex-col border-l border-chat-composer-border bg-chat-canvas"
      style={{
        minWidth: expanded ? undefined : 200,
        flex: expanded ? '1 1 100%' : state.width ? `0 1 ${state.width}px` : '0 1 66%'
      }}
    >
      {expanded ? null : (
        <NativeChatSidePanelResizer
          panelRef={panelRef}
          setState={setState}
          label={
            activeLabel
              ? t('components.native-chat.sidePanel.resizeNamed', 'Resize Chat and {{name}}', {
                  name: activeLabel
                })
              : t('components.native-chat.sidePanel.resize', 'Resize Chat and side panel')
          }
        />
      )}
      <div
        role="toolbar"
        aria-label={t('components.native-chat.sidePanel.controls', 'Side panel controls')}
        className="flex h-[var(--orca-pane-title-height)] shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-2.5"
      >
        <div className="flex min-w-0 items-center gap-1">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label={t('components.native-chat.sidePanel.tabs', 'Side panel tabs')}
            className="flex min-w-0 items-center gap-1 overflow-x-auto scrollbar-none"
            onKeyDown={(event) => {
              const target = event.target instanceof HTMLElement ? event.target : null
              if (!target || target.getAttribute('role') !== 'tab' || !activeTab) {
                return
              }
              const index = state.tabs.findIndex((tab) => tab.id === activeTab.id)
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                const step = event.key === 'ArrowRight' ? 1 : -1
                const next = state.tabs[(index + step + state.tabs.length) % state.tabs.length]
                setState((current) => selectNativeChatSidePanelTab(current, next.id))
                const list = event.currentTarget
                requestAnimationFrame(() =>
                  list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
                )
              } else if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault()
                tabCloseActions.closeTab(activeTab.id)
              }
            }}
          >
            {state.tabs.map((tab, index) => (
              <NativeChatSidePanelTabButton
                key={tab.id}
                tab={tab}
                index={index}
                count={state.tabs.length}
                active={tab.id === activeTab?.id}
                setState={setState}
                file={
                  tab.kind === 'files' && filePreview
                    ? {
                        ...filePreview,
                        relativePath: fileRoot
                          ? (relativePathInsideRoot(fileRoot, filePreview.path) ?? filePreview.path)
                          : filePreview.path,
                        dirty: fileDirty
                      }
                    : tab.kind === 'markdown' && markdownTabMeta
                      ? {
                          path: markdownTabMeta.path,
                          relativePath: markdownTabMeta.relativePath,
                          label: markdownTabMeta.title,
                          kept: true,
                          dirty: markdownTabMeta.dirty
                        }
                      : null
                }
                onKeepFileOpen={keepFileOpen}
                closeActions={tabCloseActions}
              />
            ))}
          </div>
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="chat-tool" size="icon-sm" aria-label={newTabLabel}>
                    <Plus className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={4}>
                {newTabLabel}
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" sideOffset={4} className="min-w-[240px]">
              {availableKinds.map((kind) => {
                const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
                return [
                  kind === 'side-chat' ? <DropdownMenuSeparator key={`${kind}-separator`} /> : null,
                  <DropdownMenuItem key={kind} onSelect={() => openKind(kind)}>
                    <Icon className="size-3.5" />
                    {nativeChatSidePanelKindLabel(t, kind)}
                  </DropdownMenuItem>
                ]
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="chat-tool"
                size="icon-sm"
                aria-label={expandLabel}
                aria-pressed={expanded}
                onClick={() => setState((current) => ({ ...current, expanded: !current.expanded }))}
              >
                {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {expandLabel}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="chat-tool"
                size="icon-sm"
                aria-label={hideLabel}
                onClick={() => setState((current) => ({ ...current, open: false }))}
              >
                <PanelRight className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {hideLabel}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
      {/* Hidden tabs stay mounted so switching keeps their state; closing a tab disposes it. */}
      {state.tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          hidden={tab.id !== activeTab?.id}
          className="flex min-h-0 flex-1 flex-col"
        >
          {tab.kind === 'files' ? (
            <NativeChatSidePanelFiles
              worktreeId={worktreeId}
              previewPath={filePreview?.path ?? null}
              onOpenFile={(path) => setFilePreview({ path, kept: false })}
              onKeepFileOpen={keepFileOpen}
              onDirtyChange={setFileDirty}
            />
          ) : tab.kind === 'changes' ? (
            <NativeChatSidePanelChanges
              worktreeId={worktreeId}
              visible={state.open && tab.id === activeTab?.id}
              onOpenFile={(path) => {
                setFilePreview({ path, kept: false })
                openKind('files')
              }}
            />
          ) : tab.kind === 'browser' ? (
            <NativeChatSidePanelBrowser
              worktreeId={worktreeId}
              visible={state.open && tab.id === activeTab?.id}
            />
          ) : tab.kind === 'emulator' ? (
            <NativeChatSidePanelEmulator
              worktreeId={worktreeId}
              visible={state.open && tab.id === activeTab?.id}
            />
          ) : tab.kind === 'terminal' ? (
            <NativeChatSidePanelTerminal
              worktreeId={worktreeId}
              visible={state.open && tab.id === activeTab?.id}
            />
          ) : tab.kind === 'markdown' ? (
            <NativeChatSidePanelMarkdown
              worktreeId={worktreeId}
              onDocumentChange={setMarkdownTabMeta}
            />
          ) : tab.kind === 'side-chat' ? (
            <NativeChatSidePanelSideChat visible={state.open && tab.id === activeTab?.id} />
          ) : tab.kind === 'background-tasks' ? (
            <NativeChatSidePanelBackgroundTasks
              worktreeId={worktreeId}
              paneKey={paneKey}
              inventory={backgroundTaskInventory}
              visible={state.open && tab.id === activeTab?.id}
            />
          ) : (
            <NativeChatSidePanelContent kind={tab.kind} />
          )}
        </div>
      ))}
      {activeTab ? null : (
        <SidePanelLauncher
          worktreeId={worktreeId}
          availableKinds={availableKinds}
          onOpenKind={openKind}
        />
      )}
    </aside>
  )
}
