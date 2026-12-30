import { useCallback, useEffect, useRef, useState } from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { basename, dirname } from '@/lib/path'
import { cn } from '@/lib/class-names'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { useIsNarrowerThan } from '@/components/rail-page/use-is-narrower-than'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'
import type { DockZoneId } from '../../dock-zones/chat-dock-layout-state'
import {
  createSidePanelMarkdownFile,
  isMarkdownPath,
  resolveSidePanelFileTreePosition,
  resolveSidePanelFileTreeSide
} from '../files/native-chat-side-panel-files'
import { NativeChatSidePanelFileTree } from '../files/NativeChatSidePanelFileTree'
import { useSidePanelFileTreeShortcut } from '../files/use-side-panel-file-tree-shortcut'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor,
  type SidePanelMarkdownViewMode
} from './NativeChatSidePanelMarkdownEditor'
import { NativeChatSidePanelMarkdownLanding } from './NativeChatSidePanelMarkdownLanding'
import { NativeChatSidePanelMarkdownToolbar } from './NativeChatSidePanelMarkdownToolbar'
import { SidePanelMarkdownActionsMenu } from './SidePanelMarkdownActionsMenu'
import { useSidePanelMarkdownDocument } from './use-side-panel-markdown-document'
import {
  activeMarkdownDocumentKey,
  useSidePanelMarkdownLoader,
  writeMarkdownScratchpad,
  type ActiveMarkdownDocument,
  type SidePanelMarkdownTabMeta
} from './side-panel-markdown-model'

export type { SidePanelMarkdownTabMeta }

// Below this width the panel shows the open file or the tree, not both squeezed side by side.
const NARROW_PANEL_PX = 448

export function NativeChatSidePanelMarkdown({
  worktreeId,
  dockZone,
  expanded = false,
  visible = true,
  onDocumentChange,
  onOpenNonMarkdownFile
}: {
  worktreeId: string | null
  dockZone?: DockZoneId
  expanded?: boolean
  visible?: boolean
  onDocumentChange?: (meta: SidePanelMarkdownTabMeta | null) => void
  onOpenNonMarkdownFile?: (filePath: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const root = workspaceFileRoot(worktree)
  const fileTreePosition = useAppStoreKey('settings', (settings) =>
    resolveSidePanelFileTreePosition(settings?.sidePanelFileTreePosition)
  )

  const [activeDocState, setActiveDoc] = useState<ActiveMarkdownDocument | null>(null)
  // A workspace-scoped document is only valid inside its own workspace.
  const activeDoc =
    activeDocState?.kind === 'workspace' && activeDocState.worktreeId !== worktreeId
      ? null
      : activeDocState
  const [viewMode, setViewMode] = useState<SidePanelMarkdownViewMode>('rich')
  const [showTableOfContents, setShowTableOfContents] = useState(false)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const [showFileTree, setShowFileTree] = useState(false)
  const [treeOverKey, setTreeOverKey] = useState<string | null>(null)
  const [treeRefreshKey, setTreeRefreshKey] = useState(0)
  const [treeCollapseKey, setTreeCollapseKey] = useState(0)
  const [expandedFolderCount, setExpandedFolderCount] = useState(0)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const paneRef = useRef<HTMLDivElement | null>(null)
  const narrow = useIsNarrowerThan(paneRef, NARROW_PANEL_PX)

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
    },
    []
  )

  const activeKey = activeDoc ? activeMarkdownDocumentKey(activeDoc) : null
  const toggleFileTree = useCallback(() => {
    if (narrow) {
      setTreeOverKey((current) => (current === activeKey ? null : activeKey))
      return
    }
    setShowFileTree((open) => !open)
  }, [activeKey, narrow])
  const handleCollapseAllFolders = useCallback(() => setTreeCollapseKey((count) => count + 1), [])
  useSidePanelFileTreeShortcut({
    enabled: Boolean(visible && activeDoc && worktreeId && root),
    panelRef,
    onToggle: toggleFileTree
  })
  const { load, workspaceDocs, docsLoading, refreshWorkspaceDocs, persistDocument } =
    useSidePanelMarkdownLoader({ worktreeId, root, activeDoc, activeKey })

  const loadedContent = load?.status === 'ready' && load.key === activeKey ? load.content : null
  const isFileBacked = activeDoc !== null && activeDoc.kind !== 'scratch'
  const editorFileId = activeKey ? `side-panel-markdown:${activeKey}` : null

  const markdownDoc = useSidePanelMarkdownDocument({
    fileId: loadedContent !== null ? editorFileId : null,
    initialContent: loadedContent,
    canSave: isFileBacked && loadedContent !== null,
    persist: persistDocument
  })

  const handleContentChange = useCallback(
    (next: string) => {
      markdownDoc.handleContentChange(next)
      if (activeDoc?.kind === 'scratch') {
        writeMarkdownScratchpad(next)
      }
    },
    [activeDoc?.kind, markdownDoc]
  )

  const scratchTitle = t('components.native-chat.sidePanel.markdownScratchpad', 'Scratchpad')
  const activeTitle = activeDoc
    ? activeDoc.kind === 'scratch'
      ? scratchTitle
      : basename(activeDoc.filePath)
    : null

  useEffect(() => {
    if (!activeDoc || !activeTitle) {
      onDocumentChange?.(null)
      return
    }
    onDocumentChange?.({
      title: activeTitle,
      path: activeDoc.kind === 'scratch' ? null : activeDoc.filePath,
      relativePath: activeDoc.kind === 'scratch' ? null : activeDoc.relativePath,
      dirty: isFileBacked && markdownDoc.isDirty
    })
  }, [activeDoc, activeTitle, isFileBacked, markdownDoc.isDirty, onDocumentChange])

  const handleNewDocument = async (): Promise<void> => {
    if (!worktreeId || !root) {
      setActiveDoc({ kind: 'scratch', id: 'default' })
      return
    }
    setCreating(true)
    try {
      const created = await createSidePanelMarkdownFile(worktreeId, root)
      setActiveDoc({
        kind: 'workspace',
        filePath: created.filePath,
        relativePath: created.relativePath,
        worktreeId
      })
      setTreeRefreshKey((count) => count + 1)
      void refreshWorkspaceDocs()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    }
    setCreating(false)
  }

  const handleOpenLocalFile = async (): Promise<void> => {
    try {
      const picked = await window.api.app.pickFloatingMarkdownDocument()
      if (!picked) {
        return
      }
      setActiveDoc({
        kind: 'local',
        filePath: picked.filePath,
        relativePath: picked.relativePath
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    }
  }

  const handleOpenWorkspaceDoc = useCallback(
    (doc: MarkdownDocument) => {
      if (!worktreeId) {
        return
      }
      setActiveDoc({
        kind: 'workspace',
        filePath: doc.filePath,
        relativePath: doc.relativePath,
        worktreeId
      })
    },
    [worktreeId]
  )

  const handleOpenTreeFile = useCallback(
    (filePath: string) => {
      if (!worktreeId || !root) {
        return
      }
      setTreeOverKey(null)
      if (isMarkdownPath(filePath)) {
        setActiveDoc({
          kind: 'workspace',
          filePath,
          relativePath: relativePathInsideRoot(root, filePath) ?? basename(filePath),
          worktreeId
        })
        return
      }
      onOpenNonMarkdownFile?.(filePath)
    },
    [onOpenNonMarkdownFile, root, worktreeId]
  )

  const handleOpenDocLink = useCallback(
    (target: string) => {
      const cleanTarget = target.split('#')[0]?.trim()
      if (!cleanTarget || !worktreeId) {
        return
      }
      const normalized = cleanTarget.replace(/^\.\//, '').toLowerCase()
      const matched = workspaceDocs.find(
        (doc) =>
          doc.relativePath.toLowerCase() === normalized ||
          doc.filePath.toLowerCase() === normalized ||
          basename(doc.filePath).toLowerCase() === normalized
      )
      if (matched) {
        handleOpenWorkspaceDoc(matched)
      }
    },
    [handleOpenWorkspaceDoc, workspaceDocs, worktreeId]
  )

  const copyContents = async (): Promise<void> => {
    if (loadedContent === null) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(markdownDoc.content)
      setCopied(true)
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard may refuse while the window is unfocused.
    }
  }

  if (!activeDoc || !activeTitle) {
    return (
      <NativeChatSidePanelMarkdownLanding
        hasWorkspace={Boolean(worktreeId && root)}
        creating={creating}
        docsLoading={docsLoading}
        workspaceDocs={workspaceDocs}
        onNewDocument={() => void handleNewDocument()}
        onOpenLocalFile={() => void handleOpenLocalFile()}
        onOpenWorkspaceDoc={handleOpenWorkspaceDoc}
      />
    )
  }

  const relativeDir =
    activeDoc.kind !== 'scratch' && activeDoc.relativePath.includes('/')
      ? dirname(activeDoc.relativePath)
      : ''
  const editorWorktreeId =
    activeDoc.kind === 'workspace' ? activeDoc.worktreeId : FLOATING_TERMINAL_WORKTREE_ID
  const editorFilePath = activeDoc.kind === 'scratch' ? 'scratchpad.md' : activeDoc.filePath
  const editorRuntimeEnvironmentId = activeDoc.kind === 'workspace' ? undefined : null
  const isTableOfContentsDisabled =
    loadedContent === null || !isSidePanelMarkdownTocSupported(markdownDoc.content, viewMode)
  const hasFrontMatter =
    loadedContent !== null &&
    viewMode === 'rich' &&
    extractFrontMatter(markdownDoc.content) !== null
  const actionFile =
    activeDoc.kind === 'scratch'
      ? null
      : {
          kind: activeDoc.kind,
          filePath: activeDoc.filePath,
          relativePath: activeDoc.relativePath,
          worktreeId: activeDoc.kind === 'workspace' ? activeDoc.worktreeId : null
        }

  const hasWorkspace = Boolean(worktreeId && root)
  const treeVisible = hasWorkspace && (narrow ? treeOverKey === activeKey : showFileTree)
  const treeSide = resolveSidePanelFileTreeSide(fileTreePosition, { dockZone, expanded })
  const canCollapseAll = treeVisible && expandedFolderCount > 0

  return (
    <div ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <NativeChatSidePanelMarkdownToolbar
        title={activeTitle}
        relativeDir={relativeDir}
        activeWorkspaceFilePath={activeDoc.kind === 'workspace' ? activeDoc.filePath : null}
        hasWorkspace={hasWorkspace}
        isFileBacked={isFileBacked}
        isDirty={markdownDoc.isDirty}
        saving={markdownDoc.saving}
        justSaved={markdownDoc.justSaved}
        creating={creating}
        copied={copied}
        viewMode={viewMode}
        showTableOfContents={showTableOfContents}
        isTableOfContentsDisabled={isTableOfContentsDisabled}
        showFileTree={treeVisible}
        canCollapseAllFolders={canCollapseAll}
        workspaceDocs={workspaceDocs}
        onViewModeChange={setViewMode}
        onToggleTableOfContents={() => setShowTableOfContents((open) => !open)}
        onToggleFileTree={toggleFileTree}
        onCollapseAllFolders={handleCollapseAllFolders}
        onSave={() => void markdownDoc.saveNow()}
        onCopy={() => void copyContents()}
        onNewDocument={() => void handleNewDocument()}
        onOpenLocalFile={() => void handleOpenLocalFile()}
        onShowAllDocuments={() => setActiveDoc(null)}
        onOpenWorkspaceDoc={handleOpenWorkspaceDoc}
        actionsMenu={
          <SidePanelMarkdownActionsMenu
            file={actionFile}
            exportRootRef={panelRef}
            exportFilePath={editorFilePath}
            canExportMarkdownToPdf={!isTableOfContentsDisabled}
            canShowFrontmatterToggle={hasFrontMatter}
            frontmatterVisible={showFrontmatter}
            onToggleFrontmatter={() => setShowFrontmatter((open) => !open)}
            hasWorkspace={hasWorkspace}
            treeVisible={treeVisible}
            canCollapseAll={canCollapseAll}
            onToggleTree={toggleFileTree}
            onCollapseAll={handleCollapseAllFolders}
            tocVisible={showTableOfContents}
            tocDisabled={isTableOfContentsDisabled}
            onToggleToc={() => setShowTableOfContents((open) => !open)}
          />
        }
      />
      <div
        ref={paneRef}
        className={cn('flex min-h-0 flex-1', !narrow && treeSide === 'left' && 'flex-row-reverse')}
      >
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1 flex-col',
            narrow && treeVisible ? 'hidden' : 'flex'
          )}
        >
          {loadedContent !== null && editorFileId ? (
            <NativeChatSidePanelMarkdownEditor
              fileId={editorFileId}
              viewStateId={editorFileId}
              filePath={editorFilePath}
              worktreeId={editorWorktreeId}
              runtimeEnvironmentId={editorRuntimeEnvironmentId}
              content={markdownDoc.content}
              isDirty={markdownDoc.isDirty}
              isUntitled={activeDoc.kind === 'scratch'}
              viewMode={viewMode}
              markdownDocuments={activeDoc.kind === 'workspace' ? workspaceDocs : undefined}
              showTableOfContents={showTableOfContents && !isTableOfContentsDisabled}
              fileTreeVisible={treeVisible && !narrow}
              fileTreeSide={treeSide}
              onCloseTableOfContents={() => setShowTableOfContents(false)}
              showFrontmatter={showFrontmatter}
              onContentChange={handleContentChange}
              onDirtyStateHint={markdownDoc.handleDirtyStateHint}
              onSave={(next) => void markdownDoc.saveNow(next)}
              onOpenDocLink={activeDoc.kind === 'workspace' ? handleOpenDocLink : undefined}
            />
          ) : load?.status === 'error' && load.key === activeKey ? (
            <p className="m-0 flex-1 p-4 text-xs text-chat-hint">{load.message}</p>
          ) : (
            <div className="flex-1 p-4">
              <LoaderCircle className="size-4 animate-spin text-chat-hint" />
            </div>
          )}
        </div>
        {treeVisible && worktreeId && root ? (
          <NativeChatSidePanelFileTree
            worktreeId={worktreeId}
            root={root}
            selectedPath={activeDoc.kind === 'workspace' ? activeDoc.filePath : null}
            position={treeSide}
            collapseKey={treeCollapseKey}
            onExpandedCountChange={setExpandedFolderCount}
            onOpenFile={handleOpenTreeFile}
            fill={narrow}
            refreshKey={treeRefreshKey}
          />
        ) : null}
      </div>
    </div>
  )
}
