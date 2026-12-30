import { useCallback, useEffect, useRef, useState } from 'react'
import { FolderOpen, SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { useIsNarrowerThan } from '@/components/rail-page/use-is-narrower-than'
import { cn } from '@/lib/class-names'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import type { DockZoneId } from '../../dock-zones/chat-dock-layout-state'
import { NativeChatSidePanelCustomEditor } from './NativeChatSidePanelCustomEditor'
import { NativeChatSidePanelFileTree } from './NativeChatSidePanelFileTree'
import { NativeChatSidePanelFilePreview } from './NativeChatSidePanelFilePreview'
import { NativeChatSidePanelFilesToolbar } from './NativeChatSidePanelFilesToolbar'
import { useSidePanelCustomEditorSession } from './use-side-panel-custom-editor'
import { useSidePanelFileTreeShortcut } from './use-side-panel-file-tree-shortcut'
import { isPathEqualOrDescendant } from '@/components/right-sidebar/file-explorer/navigation/file-explorer-paths'
import {
  formatSidePanelRelativeDir,
  readSidePanelFile,
  rebaseSidePanelPath,
  resolveSidePanelFileTreePosition,
  resolveSidePanelFileTreeSide
} from './native-chat-side-panel-files'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor
} from '../markdown/NativeChatSidePanelMarkdownEditor'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'

export type SidePanelFileView = 'preview' | 'code'

type FileLoad =
  | { path: string; status: 'loading' }
  | { path: string; status: 'ready'; file: RendererRuntimeFilePreviewResult }
  | { path: string; status: 'error'; message: string }

// Below this width the panel shows the open file or the tree, not both squeezed side by side.
const NARROW_PANEL_PX = 448

/** The session's workspace files: a configurable file tree beside the open file preview/editor. */
export function NativeChatSidePanelFiles({
  worktreeId,
  previewPath,
  dockZone,
  expanded = false,
  visible = true,
  dockFileOpenerKey,
  onOpenFile,
  onClosePreview,
  onKeepFileOpen,
  onDirtyChange
}: {
  worktreeId: string | null
  previewPath: string | null
  dockZone?: DockZoneId
  expanded?: boolean
  visible?: boolean
  dockFileOpenerKey?: string | null
  onOpenFile: (path: string) => void
  onClosePreview?: () => void
  onKeepFileOpen?: () => void
  onDirtyChange?: (dirty: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const root = workspaceFileRoot(worktree)
  const fileTreePosition = useAppStoreKey('settings', (settings) =>
    resolveSidePanelFileTreePosition(settings?.sidePanelFileTreePosition)
  )
  const [view, setView] = useState<SidePanelFileView>('preview')
  const [showTableOfContents, setShowTableOfContents] = useState(false)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const [showTree, setShowTree] = useState(true)
  const [collapseKey, setCollapseKey] = useState(0)
  const [expandedFolderCount, setExpandedFolderCount] = useState(0)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const paneRef = useRef<HTMLDivElement | null>(null)
  const narrow = useIsNarrowerThan(paneRef, NARROW_PANEL_PX)
  const [treeOverPath, setTreeOverPath] = useState<string | null>(null)
  const treeVisible = narrow ? (previewPath ? treeOverPath === previewPath : showTree) : showTree
  const treeSide = resolveSidePanelFileTreeSide(fileTreePosition, { dockZone, expanded })
  const [load, setLoad] = useState<FileLoad | null>(null)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)

  const toggleFileTree = useCallback(() => {
    if (narrow && previewPath) {
      setTreeOverPath((current) => (current === previewPath ? null : previewPath))
      return
    }
    setShowTree((current) => !current)
  }, [narrow, previewPath])

  const handleCollapseAllFolders = useCallback(() => {
    setCollapseKey((current) => current + 1)
  }, [])

  const handleGoToFile = useCallback(() => {
    if (!worktreeId) {
      return
    }
    appStoreActions.openModal('quick-open', {
      chatDockFilesWorktreeId: worktreeId,
      ...(dockFileOpenerKey ? { chatDockFilesOwnerTabId: dockFileOpenerKey } : {})
    })
  }, [dockFileOpenerKey, worktreeId])

  useSidePanelFileTreeShortcut({
    enabled: Boolean(visible && worktreeId && root),
    panelRef,
    onToggle: toggleFileTree
  })

  useEffect(() => {
    if (!worktreeId || !root || !previewPath) {
      setLoad(null)
      return
    }
    let live = true
    setLoad({ path: previewPath, status: 'loading' })
    readSidePanelFile(worktreeId, root, previewPath).then(
      (file) => live && setLoad({ path: previewPath, status: 'ready', file }),
      (error: unknown) =>
        live &&
        setLoad({
          path: previewPath,
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [previewPath, root, worktreeId])

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
    },
    []
  )

  const loadedFile = load?.status === 'ready' && load.path === previewPath ? load.file : null
  const editorSession = useSidePanelCustomEditorSession({
    worktreeId,
    root,
    previewPath,
    loadedFile,
    onKeepFileOpen
  })
  const {
    sidePanelFileId,
    editableTextFileId,
    eligibleCustomEditors,
    activeCustomEditor,
    isEditableMarkdown,
    isEditableTextPluginFile,
    isEditableTextDocument,
    markdownDoc,
    bytesDoc,
    isDirty: activeIsDirty,
    saving: activeSaving,
    justSaved: activeJustSaved,
    showSaveControl,
    saveTextWithFrameFlush,
    saveNow: handleToolbarSave,
    selectCustomEditor: handleSelectCustomEditor,
    selectSourceView
  } = editorSession

  useEffect(() => {
    onDirtyChange?.(activeIsDirty)
  }, [activeIsDirty, onDirtyChange])

  const handleViewChange = useCallback(
    (next: SidePanelFileView) => {
      selectSourceView()
      setView(next)
    },
    [selectSourceView]
  )

  if (!worktreeId || !root) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
        <FolderOpen className="mb-1.5 size-5 text-chat-hint" />
        <div className="text-sm font-medium text-chat-foreground-strong">
          {t('components.native-chat.sidePanel.noWorkspaceTitle', 'No workspace folder')}
        </div>
        <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
          {t(
            'components.native-chat.sidePanel.noWorkspaceBody',
            'Choose a workspace for this chat to browse its files.'
          )}
        </p>
      </div>
    )
  }

  const relative = previewPath ? (relativePathInsideRoot(root, previewPath) ?? previewPath) : ''
  const fileDir = previewPath ? formatSidePanelRelativeDir(relative) : ''
  const textContent = isEditableTextDocument
    ? markdownDoc.content
    : loadedFile && !loadedFile.isBinary
      ? loadedFile.content
      : null
  const copyContents = async (): Promise<void> => {
    if (textContent === null) {
      return
    }
    try {
      await window.api.ui.writeClipboardText(textContent)
      setCopied(true)
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // The clipboard can refuse while the window is unfocused.
    }
  }
  const canCollapseAll = treeVisible && expandedFolderCount > 0
  const markdownViewMode = view === 'preview' ? 'rich' : 'source'
  const isTableOfContentsDisabled =
    !isEditableMarkdown ||
    activeCustomEditor !== null ||
    !isSidePanelMarkdownTocSupported(markdownDoc.content, markdownViewMode)
  const hasFrontMatter =
    isEditableMarkdown &&
    activeCustomEditor === null &&
    markdownViewMode === 'rich' &&
    extractFrontMatter(markdownDoc.content) !== null

  return (
    <div ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <NativeChatSidePanelFilesToolbar
        previewPath={previewPath}
        fileDir={fileDir}
        file={
          previewPath
            ? {
                filePath: previewPath,
                relativePath: relative,
                worktreeId
              }
            : null
        }
        isEditableMarkdown={isEditableMarkdown}
        showSaveControl={showSaveControl}
        canCopy={textContent !== null}
        isDirty={activeIsDirty}
        saving={activeSaving}
        justSaved={activeJustSaved}
        copied={copied}
        view={view}
        customEditors={eligibleCustomEditors}
        activeCustomEditor={activeCustomEditor}
        showTableOfContents={showTableOfContents}
        isTableOfContentsDisabled={isTableOfContentsDisabled}
        hasFrontMatter={hasFrontMatter}
        showFrontmatter={showFrontmatter}
        treeVisible={treeVisible}
        canCollapseAll={canCollapseAll}
        exportRootRef={paneRef}
        onSave={handleToolbarSave}
        onViewChange={handleViewChange}
        onSelectCustomEditor={handleSelectCustomEditor}
        onToggleTableOfContents={() => setShowTableOfContents((open) => !open)}
        onCopy={() => void copyContents()}
        onCollapseAll={handleCollapseAllFolders}
        onToggleTree={toggleFileTree}
        onGoToFile={handleGoToFile}
        onToggleFrontmatter={() => setShowFrontmatter((open) => !open)}
      />
      <div
        ref={paneRef}
        className={cn('flex min-h-0 flex-1', !narrow && treeSide === 'left' && 'flex-row-reverse')}
      >
        {previewPath ? (
          <div className={cn('min-h-0 min-w-0 flex-1', narrow && treeVisible ? 'hidden' : 'flex')}>
            {activeCustomEditor && sidePanelFileId && loadedFile ? (
              <NativeChatSidePanelCustomEditor
                editor={activeCustomEditor}
                fileId={sidePanelFileId}
                filePath={previewPath}
                textContent={markdownDoc.content}
                onTextChange={markdownDoc.handleContentChange}
                onTextDirtyHint={markdownDoc.handleDirtyStateHint}
                onTextSave={saveTextWithFrameFlush}
                bytesDoc={bytesDoc}
              />
            ) : isEditableMarkdown && editableTextFileId ? (
              <NativeChatSidePanelMarkdownEditor
                fileId={editableTextFileId}
                viewStateId={editableTextFileId}
                filePath={previewPath}
                worktreeId={worktreeId}
                content={markdownDoc.content}
                isDirty={markdownDoc.isDirty}
                viewMode={markdownViewMode}
                showTableOfContents={showTableOfContents && !isTableOfContentsDisabled}
                fileTreeVisible={treeVisible && !narrow}
                fileTreeSide={treeSide}
                onCloseTableOfContents={() => setShowTableOfContents(false)}
                showFrontmatter={showFrontmatter}
                onContentChange={markdownDoc.handleContentChange}
                onDirtyStateHint={markdownDoc.handleDirtyStateHint}
                onSave={(next) => void markdownDoc.saveNow(next)}
              />
            ) : loadedFile ? (
              <NativeChatSidePanelFilePreview
                path={previewPath}
                file={
                  isEditableTextPluginFile
                    ? { ...loadedFile, content: markdownDoc.content }
                    : loadedFile
                }
                view={view}
                fileId={sidePanelFileId}
              />
            ) : load?.status === 'error' && load.path === previewPath ? (
              <p className="m-0 flex-1 p-4 text-xs text-chat-hint">{load.message}</p>
            ) : (
              <div className="flex-1 p-4">
                <LoaderCircle className="size-4 animate-spin text-chat-hint" />
              </div>
            )}
          </div>
        ) : narrow && treeVisible ? null : (
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
            <FolderOpen className="mb-1.5 size-5 text-chat-hint" />
            <div className="text-sm font-medium text-chat-foreground-strong">
              {t('components.native-chat.sidePanel.filesEmptyTitle', 'Open files appear here')}
            </div>
            <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
              {t(
                'components.native-chat.sidePanel.filesEmptyBody',
                'Pick a file in the tree, or click a file path in the conversation.'
              )}
            </p>
          </div>
        )}
        {treeVisible ? (
          <NativeChatSidePanelFileTree
            worktreeId={worktreeId}
            root={root}
            selectedPath={previewPath}
            position={treeSide}
            collapseKey={collapseKey}
            onExpandedCountChange={setExpandedFolderCount}
            onOpenFile={(path) => {
              setTreeOverPath(null)
              onOpenFile(path)
            }}
            onPathRenamed={(oldPath, newPath) => {
              if (!previewPath) {
                return
              }
              const rebased = rebaseSidePanelPath(previewPath, oldPath, newPath)
              if (rebased !== previewPath) {
                onOpenFile(rebased)
              }
            }}
            onPathDeleted={(deletedPath) => {
              if (previewPath && isPathEqualOrDescendant(previewPath, deletedPath)) {
                onClosePreview?.()
              }
            }}
            fill={narrow}
          />
        ) : null}
      </div>
    </div>
  )
}
