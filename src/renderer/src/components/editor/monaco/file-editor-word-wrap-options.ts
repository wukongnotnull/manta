import type { editor } from 'monaco-editor'
import {
  resolveEditorTabSize,
  resolveFileEditorWordWrap
} from '../../../../../shared/editor/editor-typography'

export function buildFileEditorWordWrapOptions(
  editorWordWrap: boolean | undefined,
  editorTabSize?: number | undefined
): Pick<editor.IStandaloneEditorConstructionOptions, 'wordWrap' | 'tabSize'> {
  return {
    wordWrap: resolveFileEditorWordWrap(editorWordWrap),
    tabSize: resolveEditorTabSize(editorTabSize)
  }
}
