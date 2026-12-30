import { useCallback, useMemo } from 'react'
import { flushEditorFrames } from '@/components/editor/save/flush/editor-pending-flush'
import {
  getFileExplorerOperationOwner,
  getFileExplorerOperationRoute
} from '@/components/right-sidebar/file-explorer/navigation/file-explorer-operation-owner'
import { writeRuntimeFileBytes } from '@/runtime/files/mutations/runtime-file-bytes-write'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'
import type { RuntimeFileReadArgs } from '@/runtime/files/runtime-file-client-types'
import {
  resolveCustomEditorChoice,
  useCustomEditorViewStore,
  useFileCustomEditors,
  type ActivePluginCustomEditor,
  type CustomEditorViewChoice
} from '@/store/plugins/file-editors/plugin-custom-editors'
import { EMPTY_EDITOR_BUFFER_VIEW_INDEX } from '@/store/slices/editor/buffers/editor-buffer-views'
import { relativePathInsideRoot } from '../../../../../../shared/file-access/cross-platform-path'
import { assertFileWriteApplied } from '../../../../../../shared/file-write/file-write-disk-precondition'
import { matchPluginFile } from '../../../../../../shared/plugins/contributions/plugin-file-match'
import { fileTypeOfPath } from '../../../../../../shared/plugins/contributions/plugin-file-type'
import { useSidePanelMarkdownDocument } from '../markdown/use-side-panel-markdown-document'
import {
  getSidePanelFileOperationContext,
  isMarkdownPath,
  writeSidePanelFile
} from './native-chat-side-panel-files'
import { useSidePanelBytesDocument } from './use-side-panel-bytes-document'

const EMPTY_EDITORS: ActivePluginCustomEditor[] = []

export function getSidePanelFileReadArgs(
  worktreeId: string,
  root: string,
  filePath: string
): RuntimeFileReadArgs | null {
  const route = getFileExplorerOperationRoute(getFileExplorerOperationOwner(worktreeId))
  if (!route) {
    return null
  }
  return {
    target: route.target,
    filePath,
    relativePath: relativePathInsideRoot(root, filePath) ?? undefined,
    worktreeId,
    connectionId: route.connectionId,
    access: { kind: 'user-file' }
  }
}

export async function writeSidePanelFileBytes(
  worktreeId: string,
  root: string,
  filePath: string,
  bytes: Uint8Array,
  expectedSha256?: string
): Promise<void> {
  const result = await writeRuntimeFileBytes(
    getSidePanelFileOperationContext(worktreeId, root),
    filePath,
    bytes,
    { kind: 'user-file' },
    expectedSha256 ? { expectedSha256, allowMissing: true } : { allowMissing: true }
  )
  assertFileWriteApplied(result)
}

export function resolveSidePanelCustomEditors({
  editors,
  isBinary,
  hasByteSource,
  choice
}: {
  editors: readonly ActivePluginCustomEditor[]
  isBinary: boolean
  hasByteSource: boolean
  choice: CustomEditorViewChoice | undefined
}): {
  eligible: ActivePluginCustomEditor[]
  active: ActivePluginCustomEditor | null
} {
  const eligible = editors.filter((editor) =>
    editor.contentKind === 'bytes' ? hasByteSource : !isBinary
  )
  return {
    eligible,
    active: resolveCustomEditorChoice(eligible, choice)
  }
}

export function useSidePanelCustomEditorSession({
  worktreeId,
  root,
  previewPath,
  loadedFile,
  onKeepFileOpen
}: {
  worktreeId: string | null
  root: string | null
  previewPath: string | null
  loadedFile: RendererRuntimeFilePreviewResult | null
  onKeepFileOpen?: () => void
}) {
  const sidePanelFileId =
    worktreeId && previewPath ? `side-panel-files:${worktreeId}:${previewPath}` : null
  const { customEditors, customEditorChoice } = useFileCustomEditors(
    sidePanelFileId,
    previewPath ?? undefined
  )
  const byteSource = useMemo(
    () =>
      worktreeId && root && previewPath
        ? getSidePanelFileReadArgs(worktreeId, root, previewPath)
        : null,
    [previewPath, root, worktreeId]
  )
  const { eligible: eligibleCustomEditors, active: activeCustomEditor } = loadedFile
    ? resolveSidePanelCustomEditors({
        editors: customEditors,
        isBinary: loadedFile.isBinary,
        hasByteSource: byteSource !== null,
        choice: customEditorChoice
      })
    : { eligible: EMPTY_EDITORS, active: null }

  const isEditableMarkdown = Boolean(
    worktreeId &&
    root &&
    previewPath &&
    loadedFile &&
    !loadedFile.isBinary &&
    isMarkdownPath(previewPath)
  )
  const isEditableTextPluginFile = Boolean(
    worktreeId &&
    root &&
    previewPath &&
    loadedFile &&
    !loadedFile.isBinary &&
    eligibleCustomEditors.some((editor) => editor.contentKind !== 'bytes')
  )
  const isEditableTextDocument = isEditableMarkdown || isEditableTextPluginFile
  const editableTextFileId = isEditableTextDocument ? sidePanelFileId : null

  const persistTextFile = useCallback(
    async (nextContent: string) => {
      if (!worktreeId || !root || !previewPath) {
        return
      }
      await writeSidePanelFile(worktreeId, root, previewPath, nextContent)
    },
    [previewPath, root, worktreeId]
  )

  const persistBytesFile = useCallback(
    async (bytes: Uint8Array, expectedSha256?: string) => {
      if (!worktreeId || !root || !previewPath) {
        return
      }
      await writeSidePanelFileBytes(worktreeId, root, previewPath, bytes, expectedSha256)
    },
    [previewPath, root, worktreeId]
  )

  const markdownDoc = useSidePanelMarkdownDocument({
    fileId: editableTextFileId,
    initialContent: isEditableTextDocument && loadedFile ? loadedFile.content : null,
    canSave: isEditableTextDocument,
    useMarkdownAutoSave: isEditableMarkdown,
    persist: persistTextFile,
    onUserEdit: onKeepFileOpen
  })

  const activeBytesEditor = activeCustomEditor?.contentKind === 'bytes' ? activeCustomEditor : null
  const activeBytesFileType = useMemo(() => {
    if (!activeBytesEditor || !previewPath) {
      return ''
    }
    const match = matchPluginFile(previewPath, activeBytesEditor)
    return match?.by === 'extension'
      ? match.extension.slice(1)
      : (fileTypeOfPath(previewPath) ?? '')
  }, [activeBytesEditor, previewPath])

  const bytesDoc = useSidePanelBytesDocument({
    fileId: sidePanelFileId,
    fileType: activeBytesFileType,
    byteSource,
    enabled: Boolean(activeBytesEditor && sidePanelFileId && loadedFile),
    persist: persistBytesFile,
    onUserEdit: onKeepFileOpen
  })

  const saveTextWithFrameFlush = useCallback(async (): Promise<boolean> => {
    if (activeCustomEditor && activeCustomEditor.contentKind !== 'bytes' && sidePanelFileId) {
      const flushed = await flushEditorFrames(EMPTY_EDITOR_BUFFER_VIEW_INDEX, sidePanelFileId)
      if (!flushed) {
        return false
      }
    }
    return markdownDoc.saveNow()
  }, [activeCustomEditor, markdownDoc, sidePanelFileId])

  const isDirty = activeBytesEditor
    ? bytesDoc.isDirty
    : isEditableTextDocument && markdownDoc.isDirty
  const saving = activeBytesEditor ? bytesDoc.saving : markdownDoc.saving
  const justSaved = activeBytesEditor ? bytesDoc.justSaved : markdownDoc.justSaved
  const showSaveControl = isEditableMarkdown || isDirty || saving || justSaved

  const selectCustomEditor = useCallback(
    (editorKey: string) => {
      if (sidePanelFileId) {
        useCustomEditorViewStore.getState().setChoice(sidePanelFileId, editorKey)
      }
    },
    [sidePanelFileId]
  )

  const selectSourceView = useCallback(() => {
    if (eligibleCustomEditors.length > 0 && sidePanelFileId) {
      useCustomEditorViewStore.getState().setChoice(sidePanelFileId, 'source')
    }
  }, [eligibleCustomEditors.length, sidePanelFileId])

  const saveNow = useCallback(() => {
    if (activeBytesEditor) {
      void bytesDoc.saveNow()
      return
    }
    void saveTextWithFrameFlush()
  }, [activeBytesEditor, bytesDoc, saveTextWithFrameFlush])

  return {
    sidePanelFileId,
    editableTextFileId,
    eligibleCustomEditors,
    activeCustomEditor,
    isEditableMarkdown,
    isEditableTextPluginFile,
    isEditableTextDocument,
    markdownDoc,
    bytesDoc,
    isDirty,
    saving,
    justSaved,
    showSaveControl,
    saveTextWithFrameFlush,
    saveNow,
    selectCustomEditor,
    selectSourceView
  }
}
