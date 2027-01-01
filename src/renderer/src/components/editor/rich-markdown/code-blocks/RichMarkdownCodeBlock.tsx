import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import type { Editor } from '@tiptap/core'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import type { NodeViewProps } from '@tiptap/react'
import { MarkdownCodeCopyButton } from '../../markdown/MarkdownCodeCopyButton'
import MermaidBlock from '../../diagrams/MermaidBlock'
import { useMermaidDiagramExpand } from '../../diagrams/use-mermaid-diagram-expand'
import { DocumentMarkdownImageCarousel } from '../../document-images/MarkdownImageCarousel'
import { resolveDocumentCarouselSrc } from '../../document-images/markdown-image-carousel-export'
import { useTranslate } from '@/i18n/use-translate'
import { recomputeOn } from '@/lib/recompute-on'
import {
  isMarkdownCarouselLanguage,
  parseMarkdownImageCarousel
} from '../../../../../../shared/markdown/markdown-carousel'
import {
  getRichMarkdownImageResolverContextVersion,
  readRichMarkdownImageResolverContext,
  subscribeRichMarkdownImageResolverContext
} from '../images/rich-markdown-image-context'
import {
  getCodeBlockLanguageLabel,
  getCodeBlockLanguages,
  isKnownCodeBlockLanguage
} from './rich-markdown-code-block-languages'

const CAROUSEL_EDIT_DEBOUNCE_MS = 250

function RichMarkdownCarouselPreview({
  editor,
  source
}: {
  editor: Editor
  source: string
}): React.JSX.Element | null {
  const [debouncedSource, setDebouncedSource] = useState(source)
  useEffect(() => {
    if (source === debouncedSource) {
      return
    }
    // Debounce live edits so typing a path does not fire per-keystroke local/SSH image reads.
    const timer = window.setTimeout(() => setDebouncedSource(source), CAROUSEL_EDIT_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [debouncedSource, source])

  const images = useMemo(
    () => (debouncedSource ? parseMarkdownImageCarousel(debouncedSource) : null),
    [debouncedSource]
  )
  const subscribe = useCallback(
    (listener: () => void) => subscribeRichMarkdownImageResolverContext(editor, listener),
    [editor]
  )
  const version = useSyncExternalStore(subscribe, () =>
    getRichMarkdownImageResolverContextVersion(editor)
  )
  const imageContext = recomputeOn([version], () => readRichMarkdownImageResolverContext(editor))
  if (
    !images ||
    (!imageContext.filePath &&
      !images.every((image) => resolveDocumentCarouselSrc(image.src, imageContext) !== null))
  ) {
    return null
  }
  return (
    <div contentEditable={false} className="carousel-preview">
      <DocumentMarkdownImageCarousel images={images} imageContext={imageContext} className="my-0" />
    </div>
  )
}

export function RichMarkdownCodeBlock({
  editor,
  node,
  updateAttributes
}: NodeViewProps): React.JSX.Element {
  const t = useTranslate()
  const language = (node.attrs.language as string) || ''
  // ProseMirror mounts every node view; defer full language options so large documents avoid per-block DOM cost on each keystroke.
  const [languageListMounted, setLanguageListMounted] = useState(false)
  const expandMermaidDiagram = useMermaidDiagramExpand()

  const isMermaid = language === 'mermaid'
  const isCarousel = isMarkdownCarouselLanguage(language)

  const mountLanguageList = useCallback(() => {
    if (languageListMounted) {
      return
    }
    // Populate before the native popup’s default action; React’s normal flush would arrive too late.
    flushSync(() => setLanguageListMounted(true))
  }, [languageListMounted])

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      updateAttributes({ language: e.target.value })
    },
    [updateAttributes]
  )

  return (
    <NodeViewWrapper className="rich-markdown-code-block-wrapper">
      <select
        className="rich-markdown-code-block-lang"
        contentEditable={false}
        aria-label={t('components.native-chat.composer.codeLanguagePick', 'Code block language')}
        value={language}
        onChange={onChange}
        onMouseDown={mountLanguageList}
        onFocus={mountLanguageList}
      >
        {languageListMounted ? (
          getCodeBlockLanguages().map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))
        ) : (
          // Closed selects need only their selected option until the user requests the list.
          <option value={language}>{getCodeBlockLanguageLabel(language)}</option>
        )}
        {/* Preserve document languages absent from the built-in list. */}
        {languageListMounted && language && !isKnownCodeBlockLanguage(language) ? (
          <option key={language} value={language}>
            {language}
          </option>
        ) : null}
      </select>
      <MarkdownCodeCopyButton inEditor getText={() => node.textContent} />
      <NodeViewContent<'pre'> as="pre" />
      {/* Keep Mermaid and carousel source editable; the rendered view below is read-only output. */}
      {isMermaid && node.textContent.trim() && (
        <div contentEditable={false} className="mermaid-preview">
          <MermaidBlock content={node.textContent.trim()} onExpand={expandMermaidDiagram} />
        </div>
      )}
      {isCarousel && <RichMarkdownCarouselPreview editor={editor} source={node.textContent} />}
    </NodeViewWrapper>
  )
}
