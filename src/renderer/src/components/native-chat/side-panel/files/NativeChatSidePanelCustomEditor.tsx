import type React from 'react'
import { Button } from '@/components/ui/button'
import PluginCustomEditorFrame from '@/components/editor/plugin-editors/PluginCustomEditorFrame'
import { useTranslate } from '@/i18n/use-translate'
import { basename } from '@/lib/path'
import type { ActivePluginCustomEditor } from '@/store/plugins/file-editors/plugin-custom-editors'
import { CUSTOM_EDITOR_DOCUMENT_MAX_BYTES } from '../../../../../../shared/plugins/frames/plugin-custom-editor-bridge'
import { formatBytes } from '../../../../../../shared/text/format-bytes'
import type { SidePanelBytesDocumentController } from './use-side-panel-bytes-document'

const noopContentChange = (_content: string): void => {}

function SurfaceMessage({
  children,
  onRetry
}: {
  children: React.ReactNode
  onRetry?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-xs text-chat-hint">
      <p className="m-0 max-w-md">{children}</p>
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          {t('auto.components.editor.PluginBytesCustomEditorSurface.retry', 'Retry')}
        </Button>
      ) : null}
    </div>
  )
}

export function NativeChatSidePanelCustomEditor({
  editor,
  fileId,
  filePath,
  textContent,
  onTextChange,
  onTextDirtyHint,
  onTextSave,
  bytesDoc
}: {
  editor: ActivePluginCustomEditor
  fileId: string
  filePath: string
  textContent: string
  onTextChange: (next: string) => void
  onTextDirtyHint: (dirty: boolean) => void
  onTextSave: () => Promise<boolean>
  bytesDoc: SidePanelBytesDocumentController
}): React.JSX.Element {
  const t = useTranslate()

  if (editor.contentKind === 'bytes') {
    const name = basename(filePath)
    if (bytesDoc.loadState.status === 'too_large') {
      return (
        <SurfaceMessage>
          {t(
            'auto.components.editor.PluginBytesCustomEditorSurface.tooLarge',
            '{{value0}} is too large to open in {{value1}} ({{value2}}; the limit is {{value3}}).',
            {
              value0: name,
              value1: editor.title,
              value2: formatBytes(bytesDoc.loadState.size),
              value3: formatBytes(CUSTOM_EDITOR_DOCUMENT_MAX_BYTES)
            }
          )}
        </SurfaceMessage>
      )
    }
    if (bytesDoc.loadState.status === 'unsupported') {
      return (
        <SurfaceMessage>
          {t(
            'auto.components.editor.PluginBytesCustomEditorSurface.unsupported',
            "{{value0}} can't read this file from where it is stored. Update the Orca server that hosts it, or switch to Source.",
            { value0: editor.title }
          )}
        </SurfaceMessage>
      )
    }
    if (bytesDoc.loadState.status === 'error') {
      return (
        <SurfaceMessage onRetry={bytesDoc.retry}>
          {t(
            'auto.components.editor.PluginBytesCustomEditorSurface.readFailed',
            "{{value0}} couldn't be read for {{value1}}. {{value2}}",
            { value0: name, value1: editor.title, value2: bytesDoc.loadState.message }
          )}
        </SurfaceMessage>
      )
    }
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <PluginCustomEditorFrame
          key={`${fileId}\u0000${editor.key}`}
          editor={editor}
          fileId={fileId}
          content=""
          readOnly={false}
          onContentChange={noopContentChange}
          onSave={bytesDoc.saveNow}
          onDirtyHint={bytesDoc.handleDirtyStateHint}
          binaryDocument={bytesDoc.document}
          onBytesChange={bytesDoc.handleBytesChange}
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PluginCustomEditorFrame
        key={`${fileId}\u0000${editor.key}`}
        editor={editor}
        fileId={fileId}
        content={textContent}
        readOnly={false}
        onContentChange={onTextChange}
        onDirtyHint={onTextDirtyHint}
        onSave={onTextSave}
      />
    </div>
  )
}
