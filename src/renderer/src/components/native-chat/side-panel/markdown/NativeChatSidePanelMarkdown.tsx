import { useCallback, useEffect, useRef, useState } from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { basename, dirname } from '@/lib/path'
import { workspaceFileRoot } from '@/lib/files/search/workspace-file-root'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'
import {
  createSidePanelMarkdownFile,
  listSidePanelMarkdownDocuments,
  readLocalUserMarkdownFile,
  readSidePanelFile,
  writeLocalUserMarkdownFile,
  writeSidePanelFile
} from '../files/native-chat-side-panel-files'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor,
  type SidePanelMarkdownViewMode
} from './NativeChatSidePanelMarkdownEditor'
import { NativeChatSidePanelMarkdownLanding } from './NativeChatSidePanelMarkdownLanding'
import { NativeChatSidePanelMarkdownToolbar } from './NativeChatSidePanelMarkdownToolbar'
import { SidePanelMarkdownActionsMenu } from './SidePanelMarkdownActionsMenu'
import { useSidePanelMarkdownDocument } from './use-side-panel-markdown-document'

const SCRATCHPAD_STORAGE_KEY = 'manta.nativeChat.sidePanel.markdownScratchpad.v1'

export type SidePanelMarkdownTabMeta = {
  title: string
  path: string | null
  relativePath: string | null
  dirty: boolean
}

type ActiveMarkdownDocument =
  | { kind: 'workspace'; filePath: string; relativePath: string; worktreeId: string }
  | { kind: 'local'; filePath: string; relativePath: string }
  | { kind: 'scratch'; id: string }

type DocumentLoadState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'ready'; content: string }
  | { key: string; status: 'error'; message: string }

function readScratchpad(): string {
  try {
    return globalThis.localStorage?.getItem(SCRATCHPAD_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function writeScratchpad(content: string): void {
  try {
    globalThis.localStorage?.setItem(SCRATCHPAD_STORAGE_KEY, content)
  } catch {
    // Storage can be full or unavailable; keep editing in memory.
  }
}

function docKey(doc: ActiveMarkdownDocument): string {
  switch (doc.kind) {
    case 'workspace':
      return `workspace:${doc.worktreeId}:${doc.filePath}`
    case 'local':
      return `local:${doc.filePath}`
    case 'scratch':
      return `scratch:${doc.id}`
  }
}

export function NativeChatSidePanelMarkdown({
  worktreeId,
  onDocumentChange
}: {
  worktreeId: string | null
  onDocumentChange?: (meta: SidePanelMarkdownTabMeta | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  const worktree = useWorktreeById(worktreeId)
  const root = workspaceFileRoot(worktree)

  const [activeDocState, setActiveDoc] = useState<ActiveMarkdownDocument | null>(null)
  // A workspace-scoped document is only valid inside its own workspace.
  const activeDoc =
    activeDocState?.kind === 'workspace' && activeDocState.worktreeId !== worktreeId
      ? null
      : activeDocState
  const [load, setLoad] = useState<DocumentLoadState | null>(null)
  const [viewMode, setViewMode] = useState<SidePanelMarkdownViewMode>('rich')
  const [showTableOfContents, setShowTableOfContents] = useState(false)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const [workspaceDocs, setWorkspaceDocs] = useState<MarkdownDocument[]>([])
  const [docsLoading, setDocsLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  const refreshWorkspaceDocs = useCallback(async () => {
    if (!worktreeId || !root) {
      setWorkspaceDocs([])
      return
    }
    setDocsLoading(true)
    let docs: Awaited<ReturnType<typeof listSidePanelMarkdownDocuments>> = []
    try {
      docs = await listSidePanelMarkdownDocuments(worktreeId, root)
    } catch {
      docs = []
    }
    setWorkspaceDocs(docs)
    setDocsLoading(false)
  }, [root, worktreeId])

  useEffect(() => {
    void refreshWorkspaceDocs()
  }, [refreshWorkspaceDocs])

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current)
      }
    },
    []
  )

  const activeKey = activeDoc ? docKey(activeDoc) : null

  useEffect(() => {
    if (!activeDoc || !activeKey) {
      setLoad(null)
      return
    }
    if (activeDoc.kind === 'scratch') {
      setLoad({ key: activeKey, status: 'ready', content: readScratchpad() })
      return
    }
    let live = true
    setLoad({ key: activeKey, status: 'loading' })
    const readPromise =
      activeDoc.kind === 'workspace'
        ? worktreeId && root
          ? readSidePanelFile(worktreeId, root, activeDoc.filePath).then((file) => {
              if (file.isBinary) {
                throw new Error(
                  t(
                    'components.native-chat.sidePanel.binaryFile',
                    'This file can’t be shown as text.'
                  )
                )
              }
              return file.content
            })
          : Promise.reject(new Error('No workspace folder'))
        : readLocalUserMarkdownFile(activeDoc.filePath)

    readPromise.then(
      (content) => live && setLoad({ key: activeKey, status: 'ready', content }),
      (error: unknown) =>
        live &&
        setLoad({
          key: activeKey,
          status: 'error',
          message: error instanceof Error ? error.message : String(error)
        })
    )
    return () => {
      live = false
    }
  }, [activeDoc, activeKey, root, t, worktreeId])

  const loadedContent = load?.status === 'ready' && load.key === activeKey ? load.content : null
  const isFileBacked = activeDoc !== null && activeDoc.kind !== 'scratch'
  const editorFileId = activeKey ? `side-panel-markdown:${activeKey}` : null

  const persistDocument = useCallback(
    async (nextContent: string) => {
      if (!activeDoc) {
        return
      }
      if (activeDoc.kind === 'workspace') {
        if (!worktreeId || !root) {
          throw new Error('The workspace host is not available yet.')
        }
        await writeSidePanelFile(worktreeId, root, activeDoc.filePath, nextContent)
        return
      }
      if (activeDoc.kind === 'local') {
        await writeLocalUserMarkdownFile(activeDoc.filePath, nextContent)
      }
    },
    [activeDoc, root, worktreeId]
  )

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
        writeScratchpad(next)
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

  return (
    <div ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <NativeChatSidePanelMarkdownToolbar
        title={activeTitle}
        relativeDir={relativeDir}
        activeWorkspaceFilePath={activeDoc.kind === 'workspace' ? activeDoc.filePath : null}
        hasWorkspace={Boolean(worktreeId && root)}
        isFileBacked={isFileBacked}
        isDirty={markdownDoc.isDirty}
        saving={markdownDoc.saving}
        justSaved={markdownDoc.justSaved}
        creating={creating}
        copied={copied}
        viewMode={viewMode}
        showTableOfContents={showTableOfContents}
        isTableOfContentsDisabled={isTableOfContentsDisabled}
        workspaceDocs={workspaceDocs}
        onViewModeChange={setViewMode}
        onToggleTableOfContents={() => setShowTableOfContents((open) => !open)}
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
          />
        }
      />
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
  )
}
