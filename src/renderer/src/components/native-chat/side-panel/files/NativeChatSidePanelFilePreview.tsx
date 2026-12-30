import { useTranslate } from '@/i18n/use-translate'
import { PluginEditorSourceFallbackNotice } from '@/components/editor/plugin-editors/PluginEditorNeedsDesktopNotice'
import { NativeChatMarkdown } from '@/components/native-chat/markdown/NativeChatMarkdown'
import { NativeChatHighlightedCode } from '@/components/native-chat/markdown/code/NativeChatHighlightedCode'
import { cn } from '@/lib/class-names'
import { basename } from '@/lib/path'
import type { RendererRuntimeFilePreviewResult } from '@/runtime/files/reads/runtime-paged-file-read'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { detectLanguage } from '../../../../../../shared/editor-language/editor-language-detect'
import { resolveEditorTabSize } from '../../../../../../shared/editor/editor-typography'
import { isMarkdownPath } from './native-chat-side-panel-files'
import type { SidePanelFileView } from './NativeChatSidePanelFiles'

/** Past this, coloring and layout cost more than a glance at the file is worth. */
const MAX_PREVIEW_CHARS = 400_000

export function NativeChatSidePanelFilePreview({
  path,
  file,
  view,
  fileId
}: {
  path: string
  file: RendererRuntimeFilePreviewResult
  view: SidePanelFileView
  fileId?: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const editorWordWrap = useAppStoreKey(
    'settings',
    (settings) => settings?.editorWordWrap !== false
  )
  const editorTabSize = useAppStoreKey('settings', (settings) =>
    resolveEditorTabSize(settings?.editorTabSize)
  )
  if (file.isBinary) {
    if (file.isImage && file.content) {
      return (
        <div className="scrollbar-sleek flex min-w-0 flex-1 items-start justify-center overflow-auto p-4">
          <img
            src={`data:${file.mimeType ?? 'image/png'};base64,${file.content}`}
            alt={basename(path)}
            className="max-w-full rounded-lg border border-chat-composer-border"
          />
        </div>
      )
    }
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {fileId ? <PluginEditorSourceFallbackNotice fileId={fileId} filePath={path} /> : null}
        <p className="m-0 min-w-0 flex-1 p-4 text-xs text-chat-hint">
          {t('components.native-chat.sidePanel.binaryFile', 'This file can’t be shown as text.')}
        </p>
      </div>
    )
  }
  const truncated = file.content.length > MAX_PREVIEW_CHARS
  const content = truncated ? file.content.slice(0, MAX_PREVIEW_CHARS) : file.content
  return (
    <div className="scrollbar-sleek min-w-0 flex-1 overflow-auto p-4">
      {truncated ? (
        <p className="mt-0 mb-2 text-xs text-chat-hint">
          {t(
            'components.native-chat.sidePanel.fileTruncated',
            'Showing the start of a large file.'
          )}
        </p>
      ) : null}
      {view === 'preview' && isMarkdownPath(path) ? (
        <NativeChatMarkdown content={content} variant="document" />
      ) : (
        <pre
          className={cn(
            'm-0 font-mono text-chat-code leading-relaxed text-chat-foreground',
            editorWordWrap && 'whitespace-pre-wrap break-words'
          )}
          style={{ tabSize: editorTabSize }}
        >
          <code>
            <NativeChatHighlightedCode code={content} language={detectLanguage(path, content)} />
          </code>
        </pre>
      )}
    </div>
  )
}
