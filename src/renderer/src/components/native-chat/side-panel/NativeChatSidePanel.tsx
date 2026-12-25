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
  closeNativeChatSidePanelTab,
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
import { NativeChatSidePanelResizer } from './NativeChatSidePanelResizer'
import { NativeChatSidePanelFiles } from './files/NativeChatSidePanelFiles'
import { NativeChatSidePanelChanges } from './changes/NativeChatSidePanelChanges'
import { NativeChatSidePanelBrowser } from './browser/NativeChatSidePanelBrowser'
import { NativeChatSidePanelEmulator } from './emulator/NativeChatSidePanelEmulator'
import { NativeChatSidePanelSideChat } from './side-chat/NativeChatSidePanelSideChat'
import { closeNativeChatSidePanelBrowsers } from './browser/native-chat-side-panel-browser'
import {
  NativeChatSidePanelMarkdown,
  type SidePanelMarkdownTabMeta
} from './markdown/NativeChatSidePanelMarkdown'
import { NativeChatSidePanelDiffCount } from './changes/NativeChatSidePanelChangeRow'
import { mergeUncommittedChanges, sumChanges } from './changes/native-chat-side-panel-changes'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { useAppStoreWithHostStatuses } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { getClientCreationActionPolicy } from '@/lib/workspace/creation/surface-policy/client-creation-action-policy'

type SetSidePanelState = (action: SetStateAction<NativeChatSidePanelState>) => void

function NativeChatSidePanelContent({
  kind
}: {
  kind: NativeChatSidePanelKind
}): React.JSX.Element {
  const t = useTranslate()
  const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <Icon className="mb-1.5 size-5 text-chat-hint" />
      <div className="text-sm font-medium text-chat-foreground-strong">
        {nativeChatSidePanelKindLabel(t, kind)}
      </div>
      <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
        {t(
          'components.native-chat.sidePanel.contentPending',
          'This session tool opens here as the panel integrations land.'
        )}
      </p>
    </div>
  )
}

function SidePanelLauncher({
  worktreeId,
  availableKinds,
  onOpenKind
}: {
  worktreeId: string | null
  availableKinds: readonly NativeChatSidePanelKind[]
  onOpenKind: (kind: NativeChatSidePanelKind) => void
}): React.JSX.Element {
  const t = useTranslate()
  const status = useAppStoreEntry('gitStatusByWorktree', worktreeId)
  const totals = status?.length ? sumChanges(mergeUncommittedChanges(status)) : null
  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto">
      <div
        role="group"
        aria-label={t('components.native-chat.sidePanel.launcher', 'Open in side panel')}
        className="m-auto flex w-full max-w-[280px] flex-col gap-1 p-3"
      >
        {availableKinds.map((kind) => {
          const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
          return (
            <button
              key={kind}
              type="button"
              className="flex h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-chat-foreground-strong transition-colors hover:bg-chat-composer-border/30 focus-visible:bg-chat-composer-border/30 focus-visible:outline-none"
              onClick={() => onOpenKind(kind)}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate text-sm">{nativeChatSidePanelKindLabel(t, kind)}</span>
              {kind === 'changes' && totals ? (
                <NativeChatSidePanelDiffCount added={totals.added} removed={totals.removed} />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export type SidePanelFilePreview = { path: string; kept: boolean }

export function NativeChatSidePanel({
  state,
  setState,
  worktreeId
}: {
  state: NativeChatSidePanelState
  setState: SetSidePanelState
  worktreeId: string | null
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
  const mobileEmulatorCreationEnabled = useAppStoreWithHostStatuses((state, statuses) => {
    const policy = getClientCreationActionPolicy(state, worktreeId, statuses)
    return policy['mobile-emulator'].state === 'enabled'
  })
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
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId) ?? null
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
  }, [state.activeTabId, state.tabs])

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
              const target = event.target as HTMLElement
              if (target.getAttribute('role') !== 'tab' || !activeTab) {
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
                setState((current) => closeNativeChatSidePanelTab(current, activeTab.id))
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
          ) : tab.kind === 'markdown' ? (
            <NativeChatSidePanelMarkdown
              worktreeId={worktreeId}
              onDocumentChange={setMarkdownTabMeta}
            />
          ) : tab.kind === 'side-chat' ? (
            <NativeChatSidePanelSideChat visible={state.open && tab.id === activeTab?.id} />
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
