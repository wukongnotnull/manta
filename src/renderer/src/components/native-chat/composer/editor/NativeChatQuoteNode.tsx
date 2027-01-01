import { closeHistory } from '@tiptap/pm/history'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import {
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type Editor,
  type NodeViewProps
} from '@tiptap/react'
import { QUOTE_NODE, splitQuotes } from '../../selection-quotes/selection-quote'
import { SelectionQuoteCard } from '../../selection-quotes/SelectionQuoteCard'
import { focusMountedNativeChatEditor } from './native-chat-mounted-editor-view'

function isQuoteParagraph(block: ProseMirrorNode | null): boolean {
  return block?.childCount === 1 && block.firstChild?.type.name === QUOTE_NODE
}

function removeQuote(editor: Editor, pos: number | undefined): boolean {
  if (pos === undefined || !editor.isEditable || editor.view.composing) {
    return false
  }
  const { doc, tr } = editor.state
  const $pos = doc.resolve(pos)
  const quote = $pos.nodeAfter
  if (quote?.type.name !== QUOTE_NODE) {
    return false
  }

  let from = pos
  let to = pos + quote.nodeSize
  if ($pos.depth === 1 && isQuoteParagraph($pos.parent)) {
    from = $pos.before()
    to = $pos.after()
    const index = $pos.index(0)
    const previous = doc.maybeChild(index - 1)
    const next = doc.maybeChild(index + 1)
    // Consecutive cards share the separator before them and the editable line after them.
    if (
      previous?.content.size === 0 &&
      index > 1 &&
      !isQuoteParagraph(doc.child(index - 2)) &&
      !isQuoteParagraph(next)
    ) {
      from -= previous.nodeSize
    }
    if (
      from > 0 &&
      next?.content.size === 0 &&
      index === doc.childCount - 2 &&
      !isQuoteParagraph(previous)
    ) {
      to = doc.content.size
    }
  }
  editor.view.dispatch(closeHistory(tr.delete(from, to)).setTime(0).scrollIntoView())
  return true
}

function removeQuoteByKey(editor: Editor, backward: boolean): boolean {
  const { doc, selection } = editor.state
  const { $from, from, to } = selection
  if (!selection.empty) {
    return to === from + 1 && removeQuote(editor, from)
  }
  const adjacent = backward ? $from.nodeBefore : $from.nodeAfter
  if (adjacent) {
    return (
      adjacent.type.name === QUOTE_NODE &&
      removeQuote(editor, backward ? from - adjacent.nodeSize : from)
    )
  }
  const index = $from.index(0) + (backward ? -1 : 1)
  return (
    isQuoteParagraph(doc.maybeChild(index)) && removeQuote(editor, $from.posAtIndex(index, 0) + 1)
  )
}

function QuoteView({ node, editor, getPos }: NodeViewProps): React.JSX.Element {
  const token = String(node.attrs.token)
  const [quote] = splitQuotes(token)
  const remove = () => {
    if (removeQuote(editor, getPos())) {
      focusMountedNativeChatEditor(editor)
    }
  }
  return (
    <NodeViewWrapper as="span" contentEditable={false}>
      {quote && typeof quote !== 'string' ? (
        <SelectionQuoteCard quote={quote} remove={remove} />
      ) : (
        token
      )}
    </NodeViewWrapper>
  )
}

export const NativeChatQuoteNode = Node.create({
  name: QUOTE_NODE,
  // Handle the whole card before the generic inline pill shortcuts.
  priority: 1001,
  group: 'inline',
  inline: true,
  atom: true,
  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => removeQuoteByKey(editor, true),
      Delete: ({ editor }) => removeQuoteByKey(editor, false)
    }
  },
  addAttributes: () => ({ token: { default: '' } }),
  addNodeView: () => ReactNodeViewRenderer(QuoteView),
  renderText: ({ node }) => String(node.attrs.token),
  renderHTML: ({ node }) => ['span', { contenteditable: 'false' }, String(node.attrs.token)]
})
