import { Suspense, useMemo, useRef } from 'react'
import { SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { useTranslate } from '@/i18n/use-translate'
import { NativeChatMarkdown } from '@/components/native-chat/markdown/NativeChatMarkdown'
import { RichMarkdownEditor } from '@/components/editor/editor-lazy-views'
import { RichMarkdownErrorBoundary } from '@/components/editor/rich-markdown/instance/RichMarkdownErrorBoundary'
import { useRichMarkdownTableOfContents } from '@/components/editor/rich-markdown/viewport/use-rich-markdown-table-of-contents'
import { MarkdownTableOfContentsPanel } from '@/components/editor/markdown/navigation/MarkdownTableOfContentsPanel'
import {
  MarkdownTocSideContext,
  resolveMarkdownTocPosition,
  resolveMarkdownTocSide,
  type MarkdownTocSide
} from '@/components/editor/markdown/navigation/markdown-toc-position'
import { getMarkdownRenderMode } from '@/components/editor/markdown/render-mode/markdown-render-mode'
import { getCachedMarkdownRichModeEligibility } from '@/components/editor/markdown/render-mode/markdown-rich-mode-eligibility-cache'
import {
  byteOrderMarkRichEditing,
  frontMatterRichEditing,
  markdownFrontMatterInner
} from '@/components/editor/markdown/source-scanning/markdown-frontmatter'
import { MarkdownWordCountBar } from '@/components/editor/markdown/statistics/MarkdownWordCountBar'
import { Collapse, HorizontalCollapse } from '@/components/ui/collapse'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/class-names'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { extractFrontMatter } from '../../../../../../shared/markdown/markdown-front-matter'
import { resolveEditorTabSize } from '../../../../../../shared/editor/editor-typography'
import { RICH_MARKDOWN_MAX_SIZE_BYTES } from '../../../../../../shared/editor/markdown/rich-markdown-size-limit'
import { formatBytes } from '../../../../../../shared/text/format-bytes'
import type { MarkdownDocument } from '../../../../../../shared/file-listing/file-document'

export type SidePanelMarkdownViewMode = 'rich' | 'source'

export function isSidePanelMarkdownTocSupported(
  content: string,
  viewMode: SidePanelMarkdownViewMode
): boolean {
  if (viewMode === 'source') {
    return false
  }
  const eligibility = getCachedMarkdownRichModeEligibility({
    content,
    sizeOverridden: false
  })
  return (
    getMarkdownRenderMode({
      exceedsRichModeSizeLimit: eligibility.exceedsSizeLimit,
      hasRichModeUnsupportedContent: eligibility.unsupportedMessage !== null,
      viewMode
    }) !== 'source'
  )
}

function SidePanelMarkdownPreview({
  content,
  showTableOfContents,
  tocSide,
  onCloseTableOfContents
}: {
  content: string
  showTableOfContents: boolean
  tocSide: MarkdownTocSide
  onCloseTableOfContents?: () => void
}): React.JSX.Element {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const { tableOfContentsItems, navigateToTableOfContentsItem } = useRichMarkdownTableOfContents(
    showTableOfContents,
    content,
    scrollContainerRef
  )
  return (
    <div
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 [container-type:inline-size]',
        tocSide === 'right' && 'flex-row-reverse'
      )}
    >
      <HorizontalCollapse
        open={showTableOfContents}
        className="min-h-0"
        innerClassName="flex min-h-0"
      >
        <MarkdownTableOfContentsPanel
          position={tocSide}
          items={tableOfContentsItems}
          onClose={onCloseTableOfContents ?? (() => {})}
          onNavigate={navigateToTableOfContentsItem}
        />
      </HorizontalCollapse>
      <div
        ref={scrollContainerRef}
        className="scrollbar-sleek min-h-0 min-w-0 flex-1 overflow-auto p-4"
      >
        <NativeChatMarkdown content={content} variant="document" />
      </div>
    </div>
  )
}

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
  const editorWordWrap = useAppStoreKey(
    'settings',
    (settings) => settings?.editorWordWrap !== false
  )
  const editorTabSize = useAppStoreKey('settings', (settings) =>
    resolveEditorTabSize(settings?.editorTabSize)
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-chat-canvas p-4">
      <Textarea
        variant="composite"
        value={content}
        aria-label={t('components.native-chat.sidePanel.markdownSourceLabel', 'Markdown source')}
        spellCheck={false}
        wrap={editorWordWrap ? 'soft' : 'off'}
        style={{ tabSize: editorTabSize }}
        onChange={(event) => onContentChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
            event.preventDefault()
            onSave(event.currentTarget.value)
          }
        }}
        className={cn('min-h-0 flex-1', !editorWordWrap && 'overflow-x-auto whitespace-pre')}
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
  showTableOfContents = false,
  fileTreeVisible = false,
  fileTreeSide = 'left',
  onCloseTableOfContents,
  showFrontmatter = true,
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
  showTableOfContents?: boolean
  fileTreeVisible?: boolean
  fileTreeSide?: 'left' | 'right'
  onCloseTableOfContents?: () => void
  showFrontmatter?: boolean
  onContentChange: (next: string) => void
  onDirtyStateHint: (dirty: boolean) => void
  onSave: (contentOverride?: string) => void
  onOpenDocLink?: (target: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const tocPosition = useAppStoreKey('settings', (settings) =>
    resolveMarkdownTocPosition(settings?.markdownTocPosition)
  )
  const tocSide = resolveMarkdownTocSide(tocPosition, { fileTreeVisible, fileTreeSide })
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
      <MarkdownTocSideContext value={tocSide}>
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
                  showTableOfContents={showTableOfContents}
                  onCloseTableOfContents={onCloseTableOfContents}
                  markdownAnnotationsEnabled={false}
                  headerSlot={
                    <Collapse open={Boolean(frontMatter && showFrontmatter)} className="shrink-0">
                      {frontMatter ? (
                        <FrontMatterNotice inner={markdownFrontMatterInner(frontMatter)} />
                      ) : null}
                    </Collapse>
                  }
                />
              </Suspense>
            </RichMarkdownErrorBoundary>
          </div>
          <MarkdownWordCountBar content={content} isDirty={isDirty} isUntitled={isUntitled} />
        </div>
      </MarkdownTocSideContext>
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
        <SidePanelMarkdownPreview
          content={content}
          showTableOfContents={showTableOfContents}
          tocSide={tocSide}
          onCloseTableOfContents={onCloseTableOfContents}
        />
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
