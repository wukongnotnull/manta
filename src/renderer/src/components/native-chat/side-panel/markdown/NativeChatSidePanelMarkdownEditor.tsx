import { Suspense, useMemo } from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { NativeChatMarkdown } from '@/components/native-chat/markdown/NativeChatMarkdown'
import { RichMarkdownEditor } from '@/components/editor/editor-lazy-views'
import { RichMarkdownErrorBoundary } from '@/components/editor/rich-markdown/instance/RichMarkdownErrorBoundary'
import { getMarkdownRenderMode } from '@/components/editor/markdown/render-mode/markdown-render-mode'
import { getCachedMarkdownRichModeEligibility } from '@/components/editor/markdown/render-mode/markdown-rich-mode-eligibility-cache'
import {
  byteOrderMarkRichEditing,
  frontMatterRichEditing,
  markdownFrontMatterInner
} from '@/components/editor/markdown/source-scanning/markdown-frontmatter'
import { MarkdownWordCountBar } from '@/components/editor/markdown/statistics/MarkdownWordCountBar'
import { Textarea } from '@/components/ui/textarea'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import { RICH_MARKDOWN_MAX_SIZE_BYTES } from '../../../../../../shared/editor/markdown/rich-markdown-size-limit'
import { formatBytes } from '../../../../../../shared/text/format-bytes'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'

export type SidePanelMarkdownViewMode = 'rich' | 'source'

function MarkdownSourceEditor({
  content,
  onContentChange,
  onSave
}: {
  content: string
  onContentChange: (next: string) => void
  onSave: (contentOverride?: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-chat-canvas p-4">
      <Textarea
        variant="composite"
        value={content}
        aria-label={t('components.native-chat.sidePanel.markdownSourceLabel', 'Markdown source')}
        spellCheck={false}
        onChange={(event) => onContentChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
            event.preventDefault()
            onSave(event.currentTarget.value)
          }
        }}
        className="min-h-0 flex-1"
      />
    </div>
  )
}

function FrontMatterNotice({ inner }: { inner: string }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="border-b border-chat-composer-border bg-muted/30 px-3 py-2">
      <div className="mb-1 text-2xs font-medium uppercase tracking-wider text-chat-hint">
        {t('auto.components.editor.EditorContent.e4b074749d', 'Front Matter')}
        <span className="ml-2 font-normal normal-case tracking-normal opacity-80">
          {t('auto.components.editor.EditorContent.56dba34e1a', '(edit in source mode)')}
        </span>
      </div>
      <pre className="m-0 max-h-24 overflow-auto whitespace-pre-wrap font-mono text-xs text-chat-hint scrollbar-sleek">
        {inner}
      </pre>
    </div>
  )
}

export function NativeChatSidePanelMarkdownEditor({
  fileId,
  viewStateId,
  filePath,
  worktreeId,
  runtimeEnvironmentId,
  content,
  isDirty,
  isUntitled = false,
  viewMode,
  markdownDocuments,
  onContentChange,
  onDirtyStateHint,
  onSave,
  onOpenDocLink
}: {
  fileId: string
  viewStateId: string
  filePath: string
  worktreeId: string
  runtimeEnvironmentId?: string | null
  content: string
  isDirty: boolean
  isUntitled?: boolean
  viewMode: SidePanelMarkdownViewMode
  markdownDocuments?: MarkdownDocument[]
  onContentChange: (next: string) => void
  onDirtyStateHint: (dirty: boolean) => void
  onSave: (contentOverride?: string) => void
  onOpenDocLink?: (target: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const eligibility = useMemo(
    () =>
      viewMode === 'rich'
        ? getCachedMarkdownRichModeEligibility({
            content,
            sizeOverridden: false
          })
        : null,
    [content, viewMode]
  )

  const renderMode = getMarkdownRenderMode({
    exceedsRichModeSizeLimit: eligibility?.exceedsSizeLimit ?? false,
    hasRichModeUnsupportedContent: (eligibility?.unsupportedMessage ?? null) !== null,
    viewMode
  })

  if (renderMode === 'rich-editor') {
    const frontMatter = extractFrontMatter(content)
    const richEditing = frontMatter
      ? frontMatterRichEditing(frontMatter)
      : byteOrderMarkRichEditing(content)
    const editorContent = richEditing ? richEditing.body : content
    const handleRichChange = richEditing
      ? (body: string): void => onContentChange(richEditing.join(body))
      : onContentChange
    const handleRichSave = richEditing
      ? (body: string): void => onSave(richEditing.join(body))
      : (body: string): void => onSave(body)

    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <RichMarkdownErrorBoundary key={viewStateId} fileId={fileId}>
            <Suspense
              fallback={
                <div className="flex min-h-0 flex-1 items-center justify-center p-4">
                  <LoaderCircle className="size-4 animate-spin text-chat-hint" />
                </div>
              }
            >
              <RichMarkdownEditor
                fileId={fileId}
                viewStateId={viewStateId}
                content={editorContent}
                filePath={filePath}
                worktreeId={worktreeId}
                runtimeEnvironmentId={runtimeEnvironmentId}
                scrollCacheKey={`${viewStateId}:rich`}
                onContentChange={handleRichChange}
                onDirtyStateHint={onDirtyStateHint}
                onSave={handleRichSave}
                onOpenDocLink={onOpenDocLink}
                markdownDocuments={markdownDocuments}
                markdownAnnotationsEnabled={false}
                headerSlot={
                  frontMatter ? (
                    <FrontMatterNotice inner={markdownFrontMatterInner(frontMatter)} />
                  ) : undefined
                }
              />
            </Suspense>
          </RichMarkdownErrorBoundary>
        </div>
        <MarkdownWordCountBar content={content} isDirty={isDirty} isUntitled={isUntitled} />
      </div>
    )
  }

  if (renderMode === 'preview') {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {eligibility?.unsupportedMessage ? (
          <div className="border-b border-chat-composer-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {eligibility.unsupportedMessage}
          </div>
        ) : null}
        <div className="scrollbar-sleek min-h-0 min-w-0 flex-1 overflow-auto p-4">
          <NativeChatMarkdown content={content} variant="document" />
        </div>
        <MarkdownWordCountBar content={content} isDirty={isDirty} isUntitled={isUntitled} />
      </div>
    )
  }

  const sizeNotice =
    viewMode === 'rich'
      ? (eligibility?.unsupportedMessage ??
        t(
          'editor.richMarkdown.tooLarge',
          'File is larger than the {{limit}} rich editing limit. Showing source mode instead.',
          { limit: formatBytes(RICH_MARKDOWN_MAX_SIZE_BYTES) }
        ))
      : null

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {sizeNotice ? (
        <div className="border-b border-chat-composer-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {sizeNotice}
        </div>
      ) : null}
      <MarkdownSourceEditor content={content} onContentChange={onContentChange} onSave={onSave} />
      <MarkdownWordCountBar content={content} isDirty={isDirty} isUntitled={isUntitled} />
    </div>
  )
}
