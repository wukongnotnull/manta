import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Check,
  Code,
  Copy,
  Eye,
  FolderOpen,
  ListDashes,
  TreeStructure as ListTree,
  SpinnerGap as LoaderCircle,
  FloppyDisk as Save
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { basename, dirname } from '@/lib/path'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { useIsNarrowerThan } from '@/components/rail-page/use-is-narrower-than'
import { cn } from '@/lib/class-names'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import { NativeChatSidePanelFileTree } from './NativeChatSidePanelFileTree'
import { NativeChatSidePanelFilePreview } from './NativeChatSidePanelFilePreview'
import {
  isMarkdownPath,
  readSidePanelFile,
  writeSidePanelFile
} from './native-chat-side-panel-files'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor
} from '../markdown/NativeChatSidePanelMarkdownEditor'
import { SidePanelMarkdownActionsMenu } from '../markdown/SidePanelMarkdownActionsMenu'
import { useSidePanelMarkdownDocument } from '../markdown/use-side-panel-markdown-document'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'

export type SidePanelFileView = 'preview' | 'code'

type FileLoad =
  | { path: string; status: 'loading' }
  | { path: string; status: 'ready'; file: RendererRuntimeFilePreviewResult }
  | { path: string; status: 'error'; message: string }

function ToolbarButton({
  label,
  pressed,
  disabled,
  onClick,
  children
}: {
  label: string
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const button = (
    <Button
      type="button"
      variant="chat-tool"
      size="icon-sm"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

// Below this width the panel shows the open file or the tree, not both squeezed side by side.
const NARROW_PANEL_PX = 448

/** The session's workspace files: the open file on the left, the tree on the right. */
export function NativeChatSidePanelFiles({
  worktreeId,
  previewPath,
  onOpenFile,
  onKeepFileOpen,
  onDirtyChange
}: {
  worktreeId: string | null
  previewPath: string | null
  onOpenFile: (path: string) => void
  onKeepFileOpen?: () => void
  onDirtyChange?: (dirty: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const root = workspaceFileRoot(worktree)
  const [view, setView] = useState<SidePanelFileView>('preview')
  const [showTableOfContents, setShowTableOfContents] = useState(false)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const [showTree, setShowTree] = useState(true)
  const paneRef = useRef<HTMLDivElement | null>(null)
  const narrow = useIsNarrowerThan(paneRef, NARROW_PANEL_PX)
  const [treeOverPath, setTreeOverPath] = useState<string | null>(null)
  const treeVisible = !previewPath || (narrow ? treeOverPath === previewPath : showTree)
  const [load, setLoad] = useState<FileLoad | null>(null)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)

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
  const isEditableMarkdown = Boolean(
    worktreeId &&
    root &&
    previewPath &&
    loadedFile &&
    !loadedFile.isBinary &&
    isMarkdownPath(previewPath)
  )
  const markdownFileId =
    isEditableMarkdown && worktreeId && previewPath
      ? `side-panel-files:${worktreeId}:${previewPath}`
      : null

  const persistMarkdown = useCallback(
    async (nextContent: string) => {
      if (!worktreeId || !root || !previewPath) {
        return
      }
      await writeSidePanelFile(worktreeId, root, previewPath, nextContent)
    },
    [previewPath, root, worktreeId]
  )

  const markdownDoc = useSidePanelMarkdownDocument({
    fileId: markdownFileId,
    initialContent: isEditableMarkdown && loadedFile ? loadedFile.content : null,
    canSave: isEditableMarkdown,
    persist: persistMarkdown,
    onUserEdit: onKeepFileOpen
  })

  useEffect(() => {
    onDirtyChange?.(isEditableMarkdown && markdownDoc.isDirty)
  }, [isEditableMarkdown, markdownDoc.isDirty, onDirtyChange])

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
  const fileDir = relative.includes('/') ? dirname(relative) : ''
  const textContent = isEditableMarkdown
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
  const copyLabel = copied
    ? t('components.native-chat.copyMessage.copied', 'Copied')
    : t('components.native-chat.sidePanel.copyFileContents', 'Copy file contents')
  const saveLabel = markdownDoc.saving
    ? t('components.native-chat.sidePanel.savingFile', 'Saving…')
    : markdownDoc.justSaved && !markdownDoc.isDirty
      ? t('components.native-chat.sidePanel.savedFile', 'Saved')
      : t('components.native-chat.sidePanel.saveFile', 'Save file')
  const treeLabel = t('components.native-chat.sidePanel.showFileTree', 'Show file tree')
  const markdownViewMode = view === 'preview' ? 'rich' : 'source'
  const isTableOfContentsDisabled =
    !isEditableMarkdown || !isSidePanelMarkdownTocSupported(markdownDoc.content, markdownViewMode)
  const tocLabel = isTableOfContentsDisabled
    ? t(
        'auto.components.editor.EditorPanelHeader.146cb5473c',
        'Table of Contents is available in rich or preview mode'
      )
    : t('auto.components.editor.EditorPanelHeader.5447c4f68f', 'Table of Contents')
  const hasFrontMatter =
    isEditableMarkdown &&
    markdownViewMode === 'rich' &&
    extractFrontMatter(markdownDoc.content) !== null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {previewPath ? (
        <div
          role="toolbar"
          aria-label={t('components.native-chat.sidePanel.filesControls', 'Files controls')}
          className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-chat-composer-border px-3"
        >
          <div className="flex min-w-0 items-center gap-1.5 text-xs">
            {fileDir ? <span className="truncate text-chat-hint">{fileDir}</span> : null}
            <span className="truncate font-medium text-chat-foreground-strong">
              {basename(previewPath)}
            </span>
            {isEditableMarkdown && markdownDoc.isDirty ? (
              <span
                className="size-1.5 shrink-0 rounded-full bg-primary"
                title={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
                aria-label={t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')}
              />
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            {isEditableMarkdown ? (
              <ToolbarButton
                label={saveLabel}
                disabled={markdownDoc.saving || !markdownDoc.isDirty}
                onClick={() => void markdownDoc.saveNow()}
              >
                {markdownDoc.saving ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : markdownDoc.justSaved && !markdownDoc.isDirty ? (
                  <Check className="size-3.5" />
                ) : (
                  <Save className="size-3.5" />
                )}
              </ToolbarButton>
            ) : null}
            <SegmentedControl<SidePanelFileView>
              value={view}
              onChange={setView}
              size="icon"
              ariaLabel={t('components.native-chat.sidePanel.fileViewMode', 'File view mode')}
              options={[
                {
                  value: 'preview',
                  label: <Eye className="size-3.5" />,
                  ariaLabel: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
                    : t('components.native-chat.sidePanel.filePreviewMode', 'Preview'),
                  tooltip: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownRichMode', 'Rich editor')
                    : t('components.native-chat.sidePanel.filePreviewMode', 'Preview')
                },
                {
                  value: 'code',
                  label: <Code className="size-3.5" />,
                  ariaLabel: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
                    : t('components.native-chat.sidePanel.fileCodeMode', 'Code'),
                  tooltip: isEditableMarkdown
                    ? t('components.native-chat.sidePanel.markdownSourceMode', 'Source')
                    : t('components.native-chat.sidePanel.fileCodeMode', 'Code')
                }
              ]}
            />
            {isEditableMarkdown ? (
              <ToolbarButton
                label={tocLabel}
                pressed={showTableOfContents && !isTableOfContentsDisabled}
                disabled={isTableOfContentsDisabled}
                onClick={() => setShowTableOfContents((open) => !open)}
              >
                <ListDashes className="size-3.5" />
              </ToolbarButton>
            ) : null}
            <ToolbarButton label={copyLabel} onClick={() => void copyContents()}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </ToolbarButton>
            <ToolbarButton
              label={treeLabel}
              pressed={treeVisible}
              onClick={() =>
                narrow
                  ? setTreeOverPath((current) => (current === previewPath ? null : previewPath))
                  : setShowTree((current) => !current)
              }
            >
              <ListTree className="size-3.5" />
            </ToolbarButton>
            {isEditableMarkdown && previewPath ? (
              <SidePanelMarkdownActionsMenu
                file={{
                  kind: 'workspace',
                  filePath: previewPath,
                  relativePath: relative,
                  worktreeId
                }}
                exportRootRef={paneRef}
                exportFilePath={previewPath}
                canExportMarkdownToPdf={!isTableOfContentsDisabled}
                canShowFrontmatterToggle={hasFrontMatter}
                frontmatterVisible={showFrontmatter}
                onToggleFrontmatter={() => setShowFrontmatter((open) => !open)}
              />
            ) : null}
          </div>
        </div>
      ) : null}
      <div ref={paneRef} className="flex min-h-0 flex-1">
        {previewPath ? (
          <div className={cn('min-h-0 min-w-0 flex-1', narrow && treeVisible ? 'hidden' : 'flex')}>
            {isEditableMarkdown && markdownFileId ? (
              <NativeChatSidePanelMarkdownEditor
                fileId={markdownFileId}
                viewStateId={markdownFileId}
                filePath={previewPath}
                worktreeId={worktreeId}
                content={markdownDoc.content}
                isDirty={markdownDoc.isDirty}
                viewMode={markdownViewMode}
                showTableOfContents={showTableOfContents && !isTableOfContentsDisabled}
                onCloseTableOfContents={() => setShowTableOfContents(false)}
                showFrontmatter={showFrontmatter}
                onContentChange={markdownDoc.handleContentChange}
                onDirtyStateHint={markdownDoc.handleDirtyStateHint}
                onSave={(next) => void markdownDoc.saveNow(next)}
              />
            ) : loadedFile ? (
              <NativeChatSidePanelFilePreview path={previewPath} file={loadedFile} view={view} />
            ) : load?.status === 'error' && load.path === previewPath ? (
              <p className="m-0 flex-1 p-4 text-xs text-chat-hint">{load.message}</p>
            ) : (
              <div className="flex-1 p-4">
                <LoaderCircle className="size-4 animate-spin text-chat-hint" />
              </div>
            )}
          </div>
        ) : narrow ? null : (
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
            <FolderOpen className="mb-1.5 size-5 text-chat-hint" />
            <div className="text-sm font-medium text-chat-foreground-strong">
              {t('components.native-chat.sidePanel.filesEmptyTitle', 'Open files appear here')}
            </div>
            <p className="m-0 max-w-60 text-xs leading-relaxed text-chat-hint">
              {t('components.native-chat.sidePanel.filesEmptyBody', 'Pick a file in the tree.')}
            </p>
          </div>
        )}
        {treeVisible ? (
          <NativeChatSidePanelFileTree
            worktreeId={worktreeId}
            root={root}
            selectedPath={previewPath}
            onOpenFile={(path) => {
              setTreeOverPath(null)
              onOpenFile(path)
            }}
            fill={narrow}
          />
        ) : null}
      </div>
    </div>
  )
}
