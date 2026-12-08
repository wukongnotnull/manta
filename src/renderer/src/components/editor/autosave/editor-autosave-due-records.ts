import type { AppState } from '@/store/types'
import type { OpenFile } from '@/store/slices/editor/types/open-file'
import { editorBufferIdOfView } from '@/store/slices/editor/buffers/editor-buffer-views'
import { canAutoSaveOpenFile, isAutosaveSuspendedForFile } from './editor-autosave'

const MARKDOWN_FILE_EXT_RE = /\.(?:md|markdown|mdx|mdown|mkd)$/i

function isMarkdownAutoSaveFile(file: OpenFile): boolean {
  return file.language === 'markdown' || MARKDOWN_FILE_EXT_RE.test(file.relativePath)
}

export type EditorAutoSaveDue = { file: OpenFile; draft: string }

/** Choose the first autosave-capable view per record; read-only/preview siblings must not cancel that record’s timer. */
export function editorAutoSaveDueRecords(
  state: AppState,
  isHeld: (state: AppState, file: OpenFile) => boolean
): Map<string, EditorAutoSaveDue> {
  const due = new Map<string, EditorAutoSaveDue>()
  const globalAutoSave = state.settings?.editorAutoSave === true
  const markdownAutoSave = state.settings?.markdownAutoSave !== false
  if (!globalAutoSave && !markdownAutoSave) {
    return due
  }
  const decided = new Set<string>()
  for (const file of state.openFiles) {
    const key = editorBufferIdOfView(state, file.id)
    if (decided.has(key) || !canAutoSaveOpenFile(file)) {
      continue
    }
    if (!globalAutoSave && !isMarkdownAutoSaveFile(file)) {
      continue
    }
    decided.add(key)
    const draft = state.editorDrafts[file.id]
    if (
      file.isDirty &&
      draft !== undefined &&
      // Why: suspension holds until the user picks a side via the banner (or saves manually).
      !isAutosaveSuspendedForFile(file) &&
      !isHeld(state, file)
    ) {
      due.set(key, { file, draft })
    }
  }
  return due
}
