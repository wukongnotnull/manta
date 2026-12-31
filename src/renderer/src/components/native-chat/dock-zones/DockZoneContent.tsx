import { lazy, Suspense, useCallback, useContext, useState } from 'react'
import type { AgentSessionBackgroundTaskState } from '../../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { relativePathInsideRoot } from '../../../../../shared/file-access/cross-platform-path'
import { appStoreActions } from '@/store/actions'
import { NativeChatViewTabContext } from '../pane/ownership/native-chat-view-memory'
import { NativeChatSidePanelFiles } from '../side-panel/files/NativeChatSidePanelFiles'
import { NativeChatSidePanelChanges } from '../side-panel/changes/NativeChatSidePanelChanges'
import { NativeChatSidePanelBrowser } from '../side-panel/browser/NativeChatSidePanelBrowser'
import { NativeChatSidePanelEmulator } from '../side-panel/emulator/NativeChatSidePanelEmulator'
import { NativeChatSidePanelSideChat } from '../side-panel/side-chat/NativeChatSidePanelSideChat'
import { NativeChatSidePanelBackgroundTasks } from '../side-panel/background-tasks/NativeChatSidePanelBackgroundTasks'
import { NativeChatSidePanelContent } from '../side-panel/NativeChatSidePanelContent'
import { NativeChatSidePanelTerminal } from '../side-panel/terminal/NativeChatSidePanelTerminal'
import {
  NativeChatSidePanelMarkdown,
  type SidePanelMarkdownTabMeta
} from '../side-panel/markdown/NativeChatSidePanelMarkdown'
import type { ChatDockTab, DockZoneId } from './chat-dock-layout-state'
import type { NativeChatSidePanelTabFile } from './DockZoneTabButton'

const BotActivityPanel = lazy(() => import('../../bots/BotActivityPanel'))
const BotConnectorsPanel = lazy(() => import('../../bots/BotConnectorsPanel'))
const BotChatsPanel = lazy(() => import('../../bots/BotChatsPanel'))
const BotPeoplePanel = lazy(() => import('../../bots/people/BotPeoplePanel'))

type SidePanelFilePreview = { path: string; kept: boolean }

export type DockZoneFileCoordination = {
  filePreview: SidePanelFilePreview | null
  fileDirty: boolean
  markdownTabMeta: SidePanelMarkdownTabMeta | null
  canPreviewFiles: boolean
  fileForTab: (tab: ChatDockTab) => NativeChatSidePanelTabFile | null
  keepFileOpen: () => void
  setFilePreview: (preview: SidePanelFilePreview | null) => void
  setFileDirty: (dirty: boolean) => void
  setMarkdownTabMeta: (meta: SidePanelMarkdownTabMeta | null) => void
  resetForClosedTabs: (filesOpen: boolean, markdownOpen: boolean) => void
}

/** Per-zone files/markdown coordination; kinds are singletons per chat, so one instance covers them. */
export function useDockZoneFileCoordination(worktreeId: string | null): DockZoneFileCoordination {
  const [filePreview, setFilePreview] = useState<SidePanelFilePreview | null>(null)
  const [fileDirty, setFileDirty] = useState(false)
  const [markdownTabMeta, setMarkdownTabMeta] = useState<SidePanelMarkdownTabMeta | null>(null)
  const fileRoot = workspaceFileRoot(useWorktreeById(worktreeId))
  const [previewOwner, setPreviewOwner] = useState(worktreeId)
  if (previewOwner !== worktreeId) {
    setPreviewOwner(worktreeId)
    setFilePreview(null)
    setFileDirty(false)
  }
  const keepFileOpen = useCallback(() => {
    setFilePreview((current) => (current ? { ...current, kept: true } : current))
  }, [])
  const fileForTab = useCallback(
    (tab: ChatDockTab): NativeChatSidePanelTabFile | null =>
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
          : null,
    [fileDirty, filePreview, fileRoot, markdownTabMeta]
  )
  const resetForClosedTabs = useCallback((filesOpen: boolean, markdownOpen: boolean) => {
    if (!filesOpen) {
      setFilePreview(null)
      setFileDirty(false)
    }
    if (!markdownOpen) {
      setMarkdownTabMeta(null)
    }
  }, [])
  return {
    filePreview,
    fileDirty,
    markdownTabMeta,
    canPreviewFiles: Boolean(worktreeId && fileRoot),
    fileForTab,
    keepFileOpen,
    setFilePreview,
    setFileDirty,
    setMarkdownTabMeta,
    resetForClosedTabs
  }
}

export function DockZoneContent({
  tab,
  zone,
  expanded,
  active,
  zoneVisible,
  sessionKey,
  worktreeId,
  paneKey,
  backgroundTaskInventory,
  coordination
}: {
  tab: ChatDockTab
  zone: DockZoneId
  expanded: boolean
  active: boolean
  zoneVisible: boolean
  sessionKey: string
  worktreeId: string | null
  paneKey?: string | null
  backgroundTaskInventory?: AgentSessionBackgroundTaskState | null
  coordination: DockZoneFileCoordination
}): React.JSX.Element {
  const { filePreview, setFilePreview, setFileDirty, keepFileOpen, setMarkdownTabMeta } =
    coordination
  const ownerTabId = useContext(NativeChatViewTabContext)?.tabId ?? null
  if (tab.kind === 'extension') {
    return (
      <div data-extension-anchor={tab.id} hidden={!active} className="min-h-0 min-w-0 flex-1" />
    )
  }
  const visible = zoneVisible && active
  return (
    <div role="tabpanel" hidden={!active} className="flex min-h-0 flex-1 flex-col">
      {tab.kind === 'bot-home' ? (
        <Suspense fallback={null}>
          <BotActivityPanel workspaceId={worktreeId} />
        </Suspense>
      ) : tab.kind === 'bot-connectors' ? (
        <Suspense fallback={null}>
          <BotConnectorsPanel workspaceId={worktreeId} />
        </Suspense>
      ) : tab.kind === 'bot-chats' ? (
        <Suspense fallback={null}>
          <BotChatsPanel workspaceId={worktreeId} />
        </Suspense>
      ) : tab.kind === 'bot-people' ? (
        <Suspense fallback={null}>
          <BotPeoplePanel workspaceId={worktreeId} alwaysRender embedded />
        </Suspense>
      ) : tab.kind === 'files' ? (
        <NativeChatSidePanelFiles
          worktreeId={worktreeId}
          previewPath={filePreview?.path ?? null}
          dockZone={zone}
          expanded={expanded}
          visible={visible}
          dockFileOpenerKey={ownerTabId ?? sessionKey}
          onOpenFile={(path) => setFilePreview({ path, kept: false })}
          onClosePreview={() => setFilePreview(null)}
          onKeepFileOpen={keepFileOpen}
          onDirtyChange={setFileDirty}
        />
      ) : tab.kind === 'changes' ? (
        <NativeChatSidePanelChanges
          worktreeId={worktreeId}
          visible={visible}
          onOpenFile={(path) => {
            setFilePreview({ path, kept: false })
            appStoreActions.openChatDockKind(sessionKey, 'files')
          }}
        />
      ) : tab.kind === 'browser' ? (
        <NativeChatSidePanelBrowser
          worktreeId={worktreeId}
          visible={visible}
          ownerSessionKey={sessionKey}
        />
      ) : tab.kind === 'emulator' ? (
        <NativeChatSidePanelEmulator worktreeId={worktreeId} visible={visible} />
      ) : tab.kind === 'terminal' ? (
        <NativeChatSidePanelTerminal
          worktreeId={worktreeId}
          visible={visible}
          ownerSessionKey={sessionKey}
        />
      ) : tab.kind === 'markdown' ? (
        <NativeChatSidePanelMarkdown
          worktreeId={worktreeId}
          dockZone={zone}
          expanded={expanded}
          visible={visible}
          onDocumentChange={setMarkdownTabMeta}
          onOpenNonMarkdownFile={(path) => {
            setFilePreview({ path, kept: false })
            appStoreActions.openChatDockKind(sessionKey, 'files')
          }}
        />
      ) : tab.kind === 'side-chat' ? (
        <NativeChatSidePanelSideChat visible={visible} />
      ) : tab.kind === 'background-tasks' ? (
        <NativeChatSidePanelBackgroundTasks
          worktreeId={worktreeId}
          paneKey={paneKey}
          inventory={backgroundTaskInventory}
          visible={visible}
        />
      ) : (
        <NativeChatSidePanelContent kind={tab.kind} />
      )}
    </div>
  )
}
