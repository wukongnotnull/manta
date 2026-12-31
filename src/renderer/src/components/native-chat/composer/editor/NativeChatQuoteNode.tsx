import { Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { QUOTE_NODE, splitQuotes } from '../../selection-quotes/selection-quote'
import { SelectionQuoteCard } from '../../selection-quotes/SelectionQuoteCard'

function QuoteView({ node, deleteNode }: NodeViewProps): React.JSX.Element {
  const token = String(node.attrs.token)
  const [quote] = splitQuotes(token)
  return (
    <NodeViewWrapper as="span" contentEditable={false}>
      {quote && typeof quote !== 'string' ? (
        <SelectionQuoteCard quote={quote} remove={deleteNode} />
      ) : (
        token
      )}
    </NodeViewWrapper>
  )
}

export const NativeChatQuoteNode = Node.create({
  name: QUOTE_NODE,
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ token: { default: '' } }),
  addNodeView: () => ReactNodeViewRenderer(QuoteView),
  renderText: ({ node }) => String(node.attrs.token),
  renderHTML: ({ node }) => ['span', { contenteditable: 'false' }, String(node.attrs.token)]
})
